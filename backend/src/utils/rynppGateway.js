const https = require("https");
const http = require("http");
const crypto = require("crypto");
const { execFile } = require("child_process");
const { URL } = require("url");

const ipv4HttpsAgent = new https.Agent({
  rejectUnauthorized: false,
  keepAlive: false,
  family: 4,
});

const ipv4HttpAgent = new http.Agent({
  keepAlive: false,
  family: 4,
});

const buildFormBody = (paramsObj) =>
  new URLSearchParams(
    Object.entries(paramsObj).reduce((acc, [k, v]) => {
      if (v !== undefined && v !== null) {
        acc[k] = String(v);
      }
      return acc;
    }, {})
  ).toString();

const postViaNodeRequest = (
  endpointUrl,
  bodyString,
  timeoutMs = 15000,
  redirectDepth = 0
) =>
  new Promise((resolve, reject) => {
    if (redirectDepth > 3) {
      return reject(new Error("Too many redirects from payment gateway"));
    }

    const parsedUrl = new URL(endpointUrl);
    const isHttps = parsedUrl.protocol === "https:";
    const transport = isHttps ? https : http;

    const options = {
      protocol: parsedUrl.protocol,
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (isHttps ? 443 : 80),
      path: `${parsedUrl.pathname}${parsedUrl.search}`,
      method: "POST",
      family: 4,
      agent: isHttps ? ipv4HttpsAgent : ipv4HttpAgent,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json, text/plain, */*",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Connection: "close",
        "Content-Length": Buffer.byteLength(bodyString),
      },
      timeout: timeoutMs,
    };

    const req = transport.request(options, (res) => {
      if (
        res.statusCode &&
        res.statusCode >= 300 &&
        res.statusCode < 400 &&
        res.headers.location
      ) {
        res.resume();
        const nextUrl = new URL(res.headers.location, endpointUrl).toString();
        return resolve(
          postViaNodeRequest(nextUrl, bodyString, timeoutMs, redirectDepth + 1)
        );
      }

      let raw = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        raw += chunk;
      });
      res.on("end", () => {
        try {
          const json = JSON.parse(raw);
          resolve({ statusCode: res.statusCode || 200, data: json, raw });
        } catch {
          resolve({ statusCode: res.statusCode || 200, data: null, raw });
        }
      });
    });

    req.on("timeout", () => {
      const err = new Error("Payment gateway request timed out");
      err.code = "ETIMEDOUT";
      req.destroy(err);
    });

    req.on("error", (err) => {
      reject(err);
    });

    req.write(bodyString);
    req.end();
  });

const postViaCurlFallback = (endpointUrl, bodyString, timeoutSec = 25) =>
  new Promise((resolve, reject) => {
    const args = [
      "-4",
      "-k",
      "-sS",
      "-L",
      "--max-time",
      String(timeoutSec),
      "-X",
      "POST",
      endpointUrl,
      "-H",
      "Content-Type: application/x-www-form-urlencoded",
      "-H",
      "Accept: application/json, text/plain, */*",
      "-A",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "--data-raw",
      bodyString,
    ];

    execFile("curl", args, { timeout: (timeoutSec + 3) * 1000 }, (err, stdout, stderr) => {
      if (err) {
        return reject(
          new Error(
            (stderr && stderr.trim()) ||
              err.message ||
              "Payment gateway unreachable"
          )
        );
      }

      const raw = String(stdout || "").trim();
      try {
        const json = JSON.parse(raw);
        resolve({ statusCode: 200, data: json, raw });
      } catch {
        resolve({ statusCode: 200, data: null, raw });
      }
    });
  });

const postFormUrlEncoded = async (
  endpointUrl,
  paramsObj,
  timeoutMs = 45000
) => {
  const bodyString = buildFormBody(paramsObj);

  try {
    const res = await postViaNodeRequest(endpointUrl, bodyString, timeoutMs);
    if (
      !res.data &&
      res.raw &&
      (res.raw.includes("Just a moment") ||
        res.raw.includes("cf-browser-verification"))
    ) {
      return await postViaCurlFallback(endpointUrl, bodyString, 40);
    }
    return res;
  } catch (nodeErr) {
    try {
      return await postViaCurlFallback(endpointUrl, bodyString, 40);
    } catch {
      throw nodeErr;
    }
  }
};

/**
 * Compute deterministic HMAC-SHA256 signature for an order using RYNPAY_CALLBACK_SECRET
 */
const createCallbackOrderSignature = ({ secret, orderId, amount }) => {
  if (!secret) return "";
  return crypto
    .createHmac("sha256", String(secret))
    .update(`${String(orderId).trim()}:${Math.round(Number(amount))}`)
    .digest("hex")
    .slice(0, 24);
};

const safeTimingEqual = (a, b) => {
  const strA = String(a || "").trim();
  const strB = String(b || "").trim();
  if (!strA || !strB || strA.length !== strB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(strA), Buffer.from(strB));
};

/**
 * Verify incoming Rynpp / Rynpay callback using RYNPAY_CALLBACK_SECRET
 */
const verifyCallbackSecret = ({
  secret,
  headers = {},
  query = {},
  payload = {},
  rawBody = "",
  expectedOrderSignature = "",
}) => {
  if (!secret) {
    return { valid: true, mode: "no_secret_configured" };
  }

  // 1. Direct secret header or query/body secret parameter
  const directSecret =
    headers["x-callback-secret"] ||
    headers["x-webhook-secret"] ||
    headers["x-rynpay-secret"] ||
    headers["x-secret-key"] ||
    query.secret ||
    query.callback_secret ||
    payload.secret ||
    payload.callback_secret ||
    (headers.authorization &&
    String(headers.authorization).startsWith("Bearer ")
      ? String(headers.authorization).slice(7).trim()
      : headers.authorization);

  if (directSecret) {
    return {
      valid: safeTimingEqual(directSecret, secret),
      mode: "direct_secret",
    };
  }

  // 2. HMAC Signature header (X-Rynpay-Signature / X-Signature / X-Hub-Signature-256)
  const rawSigHeader =
    headers["x-rynpay-signature"] ||
    headers["x-rynpp-signature"] ||
    headers["x-signature"] ||
    headers["x-hub-signature-256"] ||
    payload.signature;

  if (rawSigHeader) {
    const cleanSig = String(rawSigHeader).replace(/^sha256=/i, "").trim();
    if (safeTimingEqual(cleanSig, secret)) {
      return { valid: true, mode: "header_equals_secret" };
    }

    const candidates = [];
    if (rawBody) {
      candidates.push(
        crypto.createHmac("sha256", secret).update(rawBody).digest("hex")
      );
    }
    candidates.push(
      crypto
        .createHmac("sha256", secret)
        .update(JSON.stringify(payload))
        .digest("hex")
    );
    if (payload.order_id) {
      candidates.push(
        crypto
          .createHmac("sha256", secret)
          .update(
            `${payload.order_id}|${payload.status || ""}|${payload.amount || ""}|${payload.utr || ""}`
          )
          .digest("hex")
      );
    }

    const matched = candidates.some((c) =>
      safeTimingEqual(cleanSig.toLowerCase(), c.toLowerCase())
    );
    return { valid: matched, mode: "hmac_header" };
  }

  // 3. Verify HMAC token embedded in remark2 / remark1 during create-order
  if (expectedOrderSignature) {
    const r2 = String(payload.remark2 || "").trim();
    const r1 = String(payload.remark1 || "").trim();
    if (r2 && safeTimingEqual(r2, expectedOrderSignature)) {
      return { valid: true, mode: "remark2_hmac" };
    }
    if (r1 && r1.endsWith(`#${expectedOrderSignature}`)) {
      return { valid: true, mode: "remark1_hmac" };
    }
    // If gateway echoed a non-empty remark2 that doesn't match our HMAC, reject it
    if (r2 && !safeTimingEqual(r2, expectedOrderSignature)) {
      return { valid: false, mode: "remark2_mismatch" };
    }
  }

  return { valid: true, mode: "gateway_form_post" };
};

/**
 * Create an INR payment order on https://rynpp.com/api/create-order
 * Uses application/x-www-form-urlencoded and parses application/json response.
 */
const createRynppOrder = async ({
  createOrderUrl = "https://rynpp.com/api/create-order",
  customerMobile,
  userToken,
  callbackSecret = "",
  amount,
  orderId,
  redirectUrl,
  remark1 = "",
  remark2 = "",
}) => {
  const initialOrderId = String(orderId).trim();
  let activeSignature = callbackSecret
    ? createCallbackOrderSignature({
        secret: callbackSecret,
        orderId: initialOrderId,
        amount,
      })
    : "";

  const payload = {
    customer_mobile: String(customerMobile).trim(),
    user_token: String(userToken).trim(),
    amount: String(amount),
    order_id: initialOrderId,
    redirect_url: String(redirectUrl).trim(),
  };

  if (remark1) payload.remark1 = String(remark1);
  if (activeSignature || remark2) {
    payload.remark2 = String(activeSignature || remark2);
  }

  let { data, raw } = await postFormUrlEncoded(createOrderUrl, payload, 45000);

  // If a socket retry caused duplicate order_id on gateway, retry once with a fresh suffix
  if (
    data &&
    data.status === false &&
    String(data.message || data.msg || "")
      .toLowerCase()
      .includes("order id already exists")
  ) {
    const retryOrderId = `${initialOrderId}${Math.floor(10 + Math.random() * 89)}`;
    payload.order_id = retryOrderId;
    if (callbackSecret) {
      activeSignature = createCallbackOrderSignature({
        secret: callbackSecret,
        orderId: retryOrderId,
        amount,
      });
      payload.remark2 = activeSignature;
    }
    const retryRes = await postFormUrlEncoded(createOrderUrl, payload, 45000);
    data = retryRes.data;
    raw = retryRes.raw;
  }

  if (!data) {
    return {
      success: false,
      message: raw
        ? `Invalid JSON from gateway: ${String(raw).slice(0, 140)}`
        : "Empty response from payment gateway",
      raw,
    };
  }

  const isSuccess =
    data.status === true ||
    data.status === "true" ||
    data.status === 1 ||
    data.status === "1" ||
    String(data.status).toUpperCase() === "SUCCESS";

  const nested = data.data || data.result || {};
  const paymentUrl =
    nested.payment_url || data.payment_url || nested.paymentUrl || null;
  const gatewayOrderId =
    nested.orderId || nested.order_id || data.orderId || orderId;

  if (!isSuccess || !paymentUrl) {
    return {
      success: false,
      message:
        data.msg ||
        data.message ||
        "Payment gateway failed to generate payment_url",
      data,
    };
  }

  return {
    success: true,
    message: data.msg || data.message || "Order Created Successfully",
    sentOrderId: String(payload.order_id),
    orderId: String(gatewayOrderId),
    paymentUrl: String(paymentUrl),
    callbackSignature: activeSignature || null,
    data,
  };
};

/**
 * Check payment status on https://rynpp.com/api/check-order-status
 */
const checkRynppOrderStatus = async ({
  statusUrl = "https://rynpp.com/api/check-order-status",
  userToken,
  orderId,
}) => {
  const { data, raw } = await postFormUrlEncoded(
    statusUrl,
    {
      user_token: String(userToken).trim(),
      order_id: String(orderId).trim(),
    },
    25000
  );

  if (!data) {
    return {
      success: false,
      txnStatus: "PENDING",
      utr: null,
      message: "Unable to parse status response",
      raw,
    };
  }

  const nested = data.result || data.data || {};
  const rawTxnStatus = String(
    nested.txnStatus || nested.status || data.txnStatus || ""
  ).toUpperCase();

  const utr = nested.utr || nested.bankTxnId || data.utr || null;

  if (
    rawTxnStatus === "COMPLETED" ||
    rawTxnStatus === "SUCCESS" ||
    rawTxnStatus === "PAID"
  ) {
    return {
      success: true,
      txnStatus: "COMPLETED",
      utr: utr ? String(utr) : null,
      message: data.message || data.msg || "Payment verified",
      data,
    };
  }

  if (
    rawTxnStatus === "FAILED" ||
    rawTxnStatus === "FAILURE" ||
    rawTxnStatus === "CANCELLED" ||
    rawTxnStatus === "EXPIRED"
  ) {
    return {
      success: true,
      txnStatus: "FAILED",
      utr: null,
      message: data.message || data.msg || "Payment failed or expired",
      data,
    };
  }

  return {
    success: true,
    txnStatus: "PENDING",
    utr: utr ? String(utr) : null,
    message: data.message || data.msg || "Payment pending",
    data,
  };
};

module.exports = {
  createRynppOrder,
  checkRynppOrderStatus,
  createCallbackOrderSignature,
  verifyCallbackSecret,
};
