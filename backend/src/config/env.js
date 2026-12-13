const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.PORT || "5001", 10),
  MONGODB_URI: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/usdtweb",
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "15m",
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:3000",
  PLATFORM_TRC20_ADDRESS:
    process.env.PLATFORM_TRC20_ADDRESS || "TX9vM7e8K2jP1q3aB4c5D6e7F8g9H0jK",
  USDT_BASE_RATE_INR: parseFloat(process.env.USDT_BASE_RATE_INR || "100"),
  USDT_BONUS_PER_UNIT_INR: parseFloat(process.env.USDT_BONUS_PER_UNIT_INR || "20"),
  SMS_API_KEY: process.env.SMS_API_KEY || "",
  RYNPP_USER_TOKEN: (process.env.RYNPP_USER_TOKEN || "").trim(),
  RYNPAY_CALLBACK_SECRET: (
    process.env.RYNPAY_CALLBACK_SECRET ||
    process.env.RYNPP_CALLBACK_SECRET ||
    ""
  ).trim(),
  RYNPP_CREATE_ORDER_URL:
    process.env.RYNPP_CREATE_ORDER_URL || "https://rynpp.com/api/create-order",
  RYNPP_CHECK_STATUS_URL:
    process.env.RYNPP_CHECK_STATUS_URL ||
    "https://rynpp.com/api/check-order-status",
};

if (!env.JWT_SECRET || !env.JWT_REFRESH_SECRET) {
  throw new Error(
    "CRITICAL: JWT_SECRET and JWT_REFRESH_SECRET must be defined in environment variables."
  );
}

module.exports = env;
