const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Otp = require("../models/Otp");
const QuotaTransaction = require("../models/QuotaTransaction");
const env = require("../config/env");
const AppError = require("../utils/AppError");
const {
  generateUid,
  generateInviteCode,
  generateOtp,
  hashToken,
} = require("../utils/generators");
const { sendOtpLess } = require("../utils/smsGateway");

const signTokens = (user) => {
  const accessToken = jwt.sign(
    { sub: user._id.toString(), role: user.role, uid: user.uid },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { sub: user._id.toString(), type: "refresh" },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );

  return { accessToken, refreshToken };
};

const createUniqueUid = async () => {
  for (let i = 0; i < 10; i += 1) {
    const uid = generateUid();
    const exists = await User.exists({ uid });
    if (!exists) return uid;
  }
  return `WX${Date.now().toString().slice(-7)}`;
};

const createUniqueInviteCode = async () => {
  for (let i = 0; i < 10; i += 1) {
    const inviteCode = generateInviteCode();
    const exists = await User.exists({ inviteCode });
    if (!exists) return inviteCode;
  }
  return `wx${Date.now().toString().slice(-6)}`;
};

const sendOtp = async ({ mobileNumber, purpose, currentUser }) => {
  const targetMobile =
    purpose === "change_password" && currentUser
      ? currentUser.mobileNumber
      : mobileNumber;

  if (!targetMobile || !/^\d{10}$/.test(targetMobile)) {
    throw new AppError("Please enter a valid 10-digit mobile number", 400);
  }

  if (purpose === "signup") {
    const existing = await User.exists({ mobileNumber: targetMobile });
    if (existing) {
      throw new AppError("Mobile number is already registered. Please sign in.", 409);
    }
  }

  if (purpose === "login" || purpose === "reset_password") {
    const existing = await User.exists({ mobileNumber: targetMobile });
    if (!existing) {
      throw new AppError(
        "Account not found with this mobile number. Please create an account first.",
        404
      );
    }
  }

  const rawOtp = generateOtp();
  const smsResult = await sendOtpLess(targetMobile, rawOtp);

  if (!smsResult.success) {
    throw new AppError(
      smsResult.message || "Failed to send SMS OTP. Please try again.",
      502
    );
  }

  const otpHash = await bcrypt.hash(rawOtp, 10);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

  await Otp.deleteMany({ mobileNumber: targetMobile, purpose });
  await Otp.create({
    mobileNumber: targetMobile,
    otpHash,
    purpose,
    expiresAt,
  });

  return {
    mobileNumber: targetMobile,
    purpose,
    expiresInSeconds: 300,
  };
};

const verifyOtp = async ({ mobileNumber, otp, purpose }) => {
  const otpRecord = await Otp.findOne({ mobileNumber, purpose }).sort({
    createdAt: -1,
  });

  if (!otpRecord) {
    throw new AppError("OTP expired or not requested. Please tap Get OTP.", 400);
  }

  if (otpRecord.expiresAt < new Date()) {
    await Otp.deleteOne({ _id: otpRecord._id });
    throw new AppError("Verification OTP has expired. Please request a new one.", 400);
  }

  if (otpRecord.attempts >= 5) {
    await Otp.deleteOne({ _id: otpRecord._id });
    throw new AppError("Maximum OTP attempts exceeded. Please request a new OTP.", 429);
  }

  const isMatch = await bcrypt.compare(String(otp), otpRecord.otpHash);
  if (!isMatch) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    throw new AppError("Invalid verification OTP", 400);
  }

  await Otp.deleteOne({ _id: otpRecord._id });
  return true;
};

const registerUser = async ({ mobileNumber, password, invitationCode, otp }) => {
  const existingUser = await User.findOne({ mobileNumber });
  if (existingUser) {
    throw new AppError("Mobile number is already registered", 409);
  }

  await verifyOtp({ mobileNumber, otp, purpose: "signup" });

  let referredBy = null;
  let referrerLevel2 = null;
  let referrerLevel3 = null;

  if (invitationCode && invitationCode.trim()) {
    const cleanCode = invitationCode.trim();
    const inviter = await User.findOne({
      inviteCode: { $regex: new RegExp(`^${cleanCode.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
    });
    if (inviter) {
      referredBy = inviter._id;
      referrerLevel2 = inviter.referredBy || null;
      referrerLevel3 = inviter.referrerLevel2 || null;
    }
  }

  const uid = await createUniqueUid();
  const inviteCode = await createUniqueInviteCode();

  const user = await User.create({
    uid,
    username: uid,
    mobileNumber,
    password,
    inviteCode,
    referredBy,
    referrerLevel2,
    referrerLevel3,
    lastLoginAt: new Date(),
  });

  await QuotaTransaction.create({
    user: user._id,
    title: "Registration Bonus Init",
    category: "registration",
    type: "credit",
    amount: 0,
    currency: "INR",
    balanceAfter: 0,
  });

  const { accessToken, refreshToken } = signTokens(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
};

const loginUser = async ({ mobileNumber, password }) => {
  const user = await User.findOne({ mobileNumber }).select("+password +refreshTokenHash");
  if (!user) {
    throw new AppError(
      "Account not found with this mobile number. Please create an account first.",
      404
    );
  }

  if (user.isBlocked) {
    throw new AppError(
      "Your account has been blocked by administrator. Please contact support.",
      403
    );
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError("Incorrect password. Please enter the right password.", 401);
  }

  const { accessToken, refreshToken } = signTokens(user);
  user.refreshTokenHash = hashToken(refreshToken);
  user.lastLoginAt = new Date();
  await user.save();

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
};

const refreshUserTokens = async (incomingRefreshToken) => {
  if (!incomingRefreshToken) {
    throw new AppError("Refresh token missing", 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(incomingRefreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const user = await User.findById(decoded.sub).select("+refreshTokenHash");
  if (!user || !user.refreshTokenHash) {
    throw new AppError("Session expired. Please sign in again.", 401);
  }
  if (user.isBlocked) {
    user.refreshTokenHash = null;
    await user.save();
    throw new AppError(
      "Your account has been blocked by administrator.",
      403
    );
  }

  const incomingHash = hashToken(incomingRefreshToken);
  if (incomingHash !== user.refreshTokenHash) {
    user.refreshTokenHash = null;
    await user.save();
    throw new AppError("Invalid session token. Please sign in again.", 401);
  }

  const { accessToken, refreshToken } = signTokens(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
};

const logoutUser = async (userId) => {
  if (!userId) return;
  await User.findByIdAndUpdate(userId, { $set: { refreshTokenHash: null } });
};

const changePassword = async ({ userId, newPassword, otp }) => {
  const user = await User.findById(userId).select("+password");
  if (!user) {
    throw new AppError("User not found", 404);
  }

  await verifyOtp({
    mobileNumber: user.mobileNumber,
    otp,
    purpose: "change_password",
  });

  user.password = newPassword;
  user.refreshTokenHash = null;
  await user.save();

  const { accessToken, refreshToken } = signTokens(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
};

const forgotPassword = async ({ mobileNumber }) => {
  return sendOtp({ mobileNumber, purpose: "reset_password" });
};

const resetPassword = async ({ mobileNumber, otp, newPassword }) => {
  const user = await User.findOne({ mobileNumber }).select("+password");
  if (!user) {
    throw new AppError("No account found with this mobile number", 404);
  }

  await verifyOtp({ mobileNumber, otp, purpose: "reset_password" });

  user.password = newPassword;
  user.refreshTokenHash = null;
  await user.save();

  return { mobileNumber: user.mobileNumber };
};

module.exports = {
  sendOtp,
  registerUser,
  loginUser,
  refreshUserTokens,
  logoutUser,
  changePassword,
  forgotPassword,
  resetPassword,
};
