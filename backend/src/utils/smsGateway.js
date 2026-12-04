const https = require("https");
const env = require("../config/env");

const insecureHttpsAgent = new https.Agent({
  rejectUnauthorized: false,
});

const httpsGetRaw = (url, redirectCount = 0) =>
  new Promise((resolve, reject) => {
    if (redirectCount > 3) {
      return reject(new Error("Too many redirects from SMS gateway"));
    }

    const req = https.get(
      url,
      {
        agent: insecureHttpsAgent,
        timeout: 15000,
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          return resolve(httpsGetRaw(nextUrl, redirectCount + 1));
        }

        let raw = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          raw += chunk;
        });
        res.on("end", () => {
          resolve({ statusCode: res.statusCode || 200, raw });
        });
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error("SMS gateway request timed out"));
    });

    req.on("error", (err) => {
      reject(err);
    });
  });

const sendOtpLess = async (phoneNo, otp) => {
  try {
    const dvKey = env.SMS_API_KEY;
    if (!dvKey) {
      return {
        success: false,
        message: "SMS_API_KEY is missing in environment configuration",
      };
    }

    const url = `https://dvhosting.in/api-sms-v3.php?api_key=${encodeURIComponent(
      dvKey
    )}&number=${encodeURIComponent(phoneNo)}&otp=${encodeURIComponent(otp)}`;

    const { statusCode, raw } = await httpsGetRaw(url);

    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      // Handle plain-text response if gateway does not return JSON
      const trimmed = raw.trim();
      const lower = trimmed.toLowerCase();
      const isOk =
        statusCode >= 200 &&
        statusCode < 300 &&
        Boolean(trimmed) &&
        !lower.includes("error") &&
        !lower.includes("invalid") &&
        !lower.includes("fail");

      return {
        success: isOk,
        data: trimmed,
        message: isOk ? "OTP sent successfully" : trimmed || "SMS gateway error",
        otp,
      };
    }

    const isSuccess = Boolean(
      data?.return === true || data?.status === true || data?.success === true
    );
    const gatewayMsg = Array.isArray(data?.message)
      ? data.message.join(", ")
      : data?.message;

    return {
      success: isSuccess,
      data,
      message:
        gatewayMsg ||
        (isSuccess ? "OTP sent successfully" : "SMS gateway rejected OTP request"),
      otp,
    };
  } catch (error) {
    return {
      success: false,
      message: error.message || "Failed to connect to SMS gateway",
    };
  }
};

module.exports = { sendOtpLess };
