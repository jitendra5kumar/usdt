const crypto = require("crypto");

const generateUid = () => {
  const digits = crypto.randomInt(1000000, 9999999);
  return `WX${digits}`;
};

const generateInviteCode = () => {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let code = "wx";
  for (let i = 0; i < 6; i += 1) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
};

const generateOtp = () => {
  return String(crypto.randomInt(100000, 999999));
};

const generateOrderNumber = (prefix = "ORD") => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const suffix = crypto.randomInt(1000, 9999);
  return `${prefix}-${yyyy}${mm}${dd}-${suffix}`;
};

const hashToken = (token) => {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
};

module.exports = {
  generateUid,
  generateInviteCode,
  generateOtp,
  generateOrderNumber,
  hashToken,
};
