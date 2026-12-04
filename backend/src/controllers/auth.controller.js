const authService = require("../services/auth.service");
const walletService = require("../services/wallet.service");
const env = require("../config/env");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");

const getCookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: maxAgeMs,
  path: "/",
});

const attachAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie("accessToken", accessToken, getCookieOptions(15 * 60 * 1000));
  res.cookie(
    "refreshToken",
    refreshToken,
    getCookieOptions(7 * 24 * 60 * 60 * 1000)
  );
};

const clearAuthCookies = (res) => {
  res.clearCookie("accessToken", { path: "/" });
  res.clearCookie("refreshToken", { path: "/" });
};

const sendOtp = asyncHandler(async (req, res) => {
  const result = await authService.sendOtp({
    mobileNumber: req.body.mobileNumber,
    purpose: req.body.purpose,
    currentUser: req.user || null,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: "OTP sent successfully to your mobile number",
    data: result,
  });
});

const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.registerUser(req.body);
  attachAuthCookies(res, accessToken, refreshToken);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Account created successfully! Redirecting...",
    data: { user, accessToken },
  });
});

const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.loginUser(req.body);
  attachAuthCookies(res, accessToken, refreshToken);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Signed in successfully! Entering dashboard...",
    data: { user, accessToken },
  });
});

const refresh = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;
  const { user, accessToken, refreshToken } =
    await authService.refreshUserTokens(incomingToken);
  attachAuthCookies(res, accessToken, refreshToken);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Token refreshed",
    data: { user, accessToken },
  });
});

const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await authService.logoutUser(req.user._id);
  }
  clearAuthCookies(res);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Logged out successfully",
  });
});

const getCurrentUser = asyncHandler(async (req, res) => {
  const summary = await walletService.getWalletSummary(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Authenticated user profile fetched",
    data: summary,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.changePassword({
    userId: req.user._id,
    newPassword: req.body.newPassword,
    otp: req.body.otp,
  });
  attachAuthCookies(res, accessToken, refreshToken);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Password changed successfully!",
    data: { user, accessToken },
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword({
    mobileNumber: req.body.mobileNumber,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: "Password reset OTP sent to your mobile number",
    data: result,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Password reset successfully! Please sign in.",
    data: result,
  });
});

module.exports = {
  sendOtp,
  register,
  login,
  refresh,
  logout,
  getCurrentUser,
  changePassword,
  forgotPassword,
  resetPassword,
};
