const express = require("express");
const authController = require("../controllers/auth.controller");
const { protect, optionalProtect } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const { authLimiter, otpLimiter } = require("../middlewares/rateLimit.middleware");
const {
  sendOtpSchema,
  registerSchema,
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require("../validators/auth.validator");

const router = express.Router();

router.post(
  "/send-otp",
  otpLimiter,
  optionalProtect,
  validate(sendOtpSchema),
  authController.sendOtp
);

router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  authController.register
);

router.post("/login", authLimiter, validate(loginSchema), authController.login);

router.post("/refresh", authController.refresh);

router.post("/logout", optionalProtect, authController.logout);

router.get("/me", protect, authController.getCurrentUser);

router.put(
  "/change-password",
  protect,
  validate(changePasswordSchema),
  authController.changePassword
);

router.post(
  "/forgot-password",
  otpLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);

router.post(
  "/reset-password",
  authLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);

module.exports = router;
