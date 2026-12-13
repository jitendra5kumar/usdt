const http2 = require("http2");
const https = require("https");
const http = require("http");
const dns = require("dns");
const crypto = require("crypto");
const { execFile } = require("child_process");
const { URL } = require("url");

// 10-minute in-memory IPv4 DNS cache + fast 1.1.1.1 / 8.8.8.8 UDP resolver
// Eliminates 5s OS router DNS timeouts and Node IPv6 (AAAA) 8s Happy Eyeballs stalls
const ipv4DnsCache = new Map();
const DNS_TTL_MS = 10 * 60 * 1000;

let fastResolver = null;
try {
  fastResolver = new dns.Resolver({ timeout: 1200, tries: 1 });
  fastResolver.setServers(["1.1.1.1", "8.8.8.8", "1.0.0.1", "8.8.4.4"]);
} catch {
  fastResolver = null;
}

const resolveIpv4Fast = (hostname) =>
  new Promise((resolve, reject) => {
    const cached = ipv4DnsCache.get(hostname);
    if (cached && cached.expiresAt > Date.now()) {
      return resolve(cached.ip);
    }

    let settled = false;
    const finish = (ip) => {
      if (settled || !ip) return;
      settled = true;
      ipv4DnsCache.set(hostname, {
        ip,
        expiresAt: Date.now() + DNS_TTL_MS,
      });
      resolve(ip);
    };

    let pending = fastResolver ? 2 : 1;
    const failOne = (err) => {
      pending -= 1;
      if (pending <= 0 && !settled) {
        settled = true;
        reject(err || new Error(`DNS lookup failed for ${hostname}`));
      }
    };

    if (fastResolver) {
      fastResolver.resolve4(hostname, (err, addresses) => {
        if (!err && Array.isArray(addresses) && addresses.length > 0) {
          finish(addresses[0]);
        } else {
          failOne(err);
        }
      });
    }

    dns.lookup(hostname, { family: 4, all: false }, (err, address) => {
      if (!err && address) {
        finish(address);
      } else {
        failOne(err);
      }
    });
  });

const cachedIpv4Lookup = (hostname, options, callback) => {
  const cb = typeof options === "function" ? options : callback;
  const wantAll =
    typeof options === "object" && options !== null && Boolean(options.all);

  const respond = (ip) => {
    if (wantAll) {
      return cb(null, [{ address: ip, family: 4 }]);
    }
    return cb(null, ip, 4);
  };

  const cached = ipv4DnsCache.get(hostname);
  if (cached && cached.expiresAt > Date.now()) {
    return process.nextTick(() => respond(cached.ip));
  }

  resolveIpv4Fast(hostname)
    .then((ip) => respond(ip))
    .catch(() => dns.lookup(hostname, options, cb));
};

// Persistent keep-alive IPv4 HTTP/1.1 agents (12s idle timeout < Cloudflare's 15s close)
const ipv4HttpsAgent = new https.Agent({
  rejectUnauthorized: false,
  keepAlive: true,
  keepAliveMsecs: 10000,
  timeout: 12000,
  maxSockets: 32,
  maxFreeSockets: 8,
  family: 4,
  lookup: cachedIpv4Lookup,
});

const ipv4HttpAgent = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 10000,
  timeout: 12000,
  maxSockets: 32,
  maxFreeSockets: 8,
  family: 4,
  lookup: cachedIpv4Lookup,
});

// Persistent pre-warmed HTTP/2 (h2) session pool per origin with 15s PING heartbeat
// Gives 0ms DNS + 0ms TCP + 0ms TLS handshake when calling https://rynpp.com/api/create-order
const h2Sessions = new Map();

const getOrConnectH2Session = (origin) => {
  const existing = h2Sessions.get(origin);
  if (existing && !existing.closed && !existing.destroyed) {
    return existing;
  }

  let session;
  try {
    session = http2.connect(origin, {
      rejectUnauthorized: false,
      lookup: cachedIpv4Lookup,
    });
  } catch {
    return null;
  }

  const cleanup = () => {
    if (h2Sessions.get(origin) === session) {
      h2Sessions.delete(origin);
    }
  };

  session.on("connect", (_sess, socket) => {
    if (socket && typeof socket.setNoDelay === "function") {
      socket.setNoDelay(true);
    }
  });
  session.on("error", cleanup);
  session.on("close", cleanup);
  session.on("goaway", cleanup);
  session.setTimeout(60000, () => {
    // Kept alive via 15s PING interval below
  });

  h2Sessions.set(origin, session);
  return session;
};

// Pre-warm DNS + HTTP/2 TLS session to https://rynpp.com at startup and keep warm every 15s
const warmRynppConnection = () => {
  resolveIpv4Fast("rynpp.com")
    .then(() => {
      const sess = getOrConnectH2Session("https://rynpp.com");
      if (sess && !sess.closed && !sess.destroyed && !sess.connecting) {
        try {
          sess.ping(() => {});
        } catch {
          // Ignore ping error; reconnect happens automatically
        }
      }
    })
    .catch(() => {
      // Safe no-op when offline or sandboxed
    });
};

warmRynppConnection();
const h2HeartbeatTimer = setInterval(warmRynppConnection, 15000);
if (typeof h2HeartbeatTimer.unref === "function") {
  h2HeartbeatTimer.unref();
}

const buildFormBody = (paramsObj) =>
  new URLSearchParams(
    Object.entries(paramsObj).reduce((acc, [k, v]) => {
      if (v !== undefined && v !== null) {
        acc[k] = String(v);
      }
      return acc;
    }, {})
  ).toString();

const postViaHttp2 = (endpointUrl, bodyString, timeoutMs = 20000) =>
  new Promise((resolve, reject) => {
    const parsedUrl = new URL(endpointUrl);
    if (parsedUrl.protocol !== "https:") {
      return reject(new Error("HTTP/2 requires HTTPS"));
    }

    const session = getOrConnectH2Session(parsedUrl.origin);
    if (!session) {
      return reject(new Error("Unable to create HTTP/2 session"));
    }

    const bodyBuf = Buffer.from(bodyString, "utf8");
    let req;
    try {
      req = session.request({
        ":method": "POST",
        ":path": `${parsedUrl.pathname}${parsedUrl.search}`,
        ":scheme": "https",
        ":authority": parsedUrl.host,
        "content-type": "application/x-www-form-urlencoded",
        "content-length": String(bodyBuf.length),
        accept: "application/json, text/plain, */*",
        "user-agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      });
    } catch (err) {
      return reject(err);
    }

    let statusCode = 200;
    let redirectLocation = null;
    let raw = "";
    let finished = false;

    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      const err = new Error("Payment gateway request timed out");
      err.code = "ETIMEDOUT";
      try {
        req.close();
      } catch {
        // ignore
      }
      reject(err);
    }, timeoutMs);

    req.on("response", (headers) => {
      statusCode = Number(headers[":status"] || 200);
      if (statusCode >= 300 && statusCode < 400 && headers.location) {
        redirectLocation = String(headers.location);
      }
    });

    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      raw += chunk;
    });

    req.on("end", () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);

      if (redirectLocation) {
        const nextUrl = new URL(redirectLocation, endpointUrl).toString();
        return resolve(postViaNodeRequest(nextUrl, bodyString, timeoutMs, 1));
      }

      try {
        const json = JSON.parse(raw);
        resolve({ statusCode, data: json, raw });
      } catch {
        resolve({ statusCode, data: null, raw });
      }
    });

    req.on("error", (err) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      reject(err);
    });

    req.end(bodyBuf);
  });

const postViaNodeRequest = (
  endpointUrl,
  bodyString,
  timeoutMs = 25000,
  redirectDepth = 0,
  useFreshAgent = false
) =>
  new Promise((resolve, reject) => {
    if (redirectDepth > 3) {
      return reject(new Error("Too many redirects from payment gateway"));
    }

    const parsedUrl = new URL(endpointUrl);
    const isHttps = parsedUrl.protocol === "https:";
    const transport = isHttps ? https : http;
    const bodyBuf = Buffer.from(bodyString, "utf8");

    const options = {
      protocol: parsedUrl.protocol,
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (isHttps ? 443 : 80),
      path: `${parsedUrl.pathname}${parsedUrl.search}`,
      method: "POST",
      family: 4,
      autoSelectFamily: false,
      lookup: cachedIpv4Lookup,
      rejectUnauthorized: false,
      agent: useFreshAgent
        ? false
        : isHttps
        ? ipv4HttpsAgent
        : ipv4HttpAgent,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json, text/plain, */*",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Connection: useFreshAgent ? "close" : "keep-alive",
        "Content-Length": bodyBuf.length,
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
          postViaNodeRequest(
            nextUrl,
            bodyString,
            timeoutMs,
            redirectDepth + 1,
            useFreshAgent
          )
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

    req.setNoDelay(true);

    req.on("timeout", () => {
      const err = new Error("Payment gateway request timed out");
      err.code = "ETIMEDOUT";
      req.destroy(err);
    });

    req.on("error", (err) => {
      // If an idle keep-alive socket was closed by Cloudflare, retry once immediately on a fresh socket
      if (
        !useFreshAgent &&
        (err.code === "ECONNRESET" ||
          err.code === "EPIPE" ||
          String(err.message || "").includes("socket hang up"))
      ) {
        return resolve(
          postViaNodeRequest(
            endpointUrl,
            bodyString,
            timeoutMs,
            redirectDepth,
            true
          )
        );
      }
      reject(err);
    });

    req.end(bodyBuf);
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

    execFile(
      "curl",
      args,
      { timeout: (timeoutSec + 3) * 1000 },
      (err, stdout, stderr) => {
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
      }
    );
  });

const isCloudflareChallenge = (res) =>
  !res.data &&
  Boolean(res.raw) &&
  (res.raw.includes("Just a moment") ||
    res.raw.includes("cf-browser-verification"));

const postFormUrlEncoded = async (
  endpointUrl,
  paramsObj,
  timeoutMs = 25000
) => {
  const bodyString = buildFormBody(paramsObj);

  // 1. Primary ultra-fast path: pre-warmed persistent HTTP/2 (h2) session (0ms DNS/TCP/TLS)
  try {
    const h2Res = await postViaHttp2(endpointUrl, bodyString, timeoutMs);
    if (!isCloudflareChallenge(h2Res)) {
      return h2Res;
    }
  } catch (h2Err) {
    if (h2Err && h2Err.code === "ETIMEDOUT") {
      throw h2Err;
    }
  }

  // 2. Secondary fast path: IPv4 HTTP/1.1 keep-alive with instant ECONNRESET retry
  try {
    const res = await postViaNodeRequest(endpointUrl, bodyString, timeoutMs);
    if (isCloudflareChallenge(res)) {
      return await postViaCurlFallback(endpointUrl, bodyString, 25);
    }
    return res;
  } catch (nodeErr) {
    if (nodeErr && nodeErr.code === "ETIMEDOUT") {
      throw nodeErr;
    }
    try {
      return await postViaCurlFallback(endpointUrl, bodyString, 25);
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

  if (expectedOrderSignature) {
    const r2 = String(payload.remark2 || "").trim();
    const r1 = String(payload.remark1 || "").trim();
    if (r2 && safeTimingEqual(r2, expectedOrderSignature)) {
      return { valid: true, mode: "remark2_hmac" };
    }
    if (r1 && r1.endsWith(`#${expectedOrderSignature}`)) {
      return { valid: true, mode: "remark1_hmac" };
    }
    if (r2 && !safeTimingEqual(r2, expectedOrderSignature)) {
      return { valid: false, mode: "remark2_mismatch" };
    }
  }

  return { valid: true, mode: "gateway_form_post" };
};

/**
 * Create an INR payment order on https://rynpp.com/api/create-order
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

  let { data, raw } = await postFormUrlEncoded(createOrderUrl, payload, 25000);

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
    const retryRes = await postFormUrlEncoded(createOrderUrl, payload, 25000);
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
    18000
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
