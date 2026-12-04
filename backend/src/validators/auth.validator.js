const { z } = require("zod");

const mobileRegex = /^\d{10}$/;
const otpRegex = /^\d{6}$/;

const sendOtpSchema = z.object({
  body: z.object({
    mobileNumber: z
      .string()
      .trim()
      .regex(mobileRegex, "Please enter a valid 10-digit mobile number")
      .optional(),
    purpose: z
      .enum(["signup", "login", "change_password", "reset_password"])
      .default("login"),
  }),
});

const registerSchema = z.object({
  body: z
    .object({
      mobileNumber: z
        .string()
        .trim()
        .regex(mobileRegex, "Please enter a valid 10-digit mobile number"),
      password: z
        .string()
        .min(6, "Password must be at least 6 characters long")
        .max(100, "Password is too long"),
      confirmPassword: z.string().min(6, "Confirm password is required"),
      invitationCode: z.string().trim().max(32).optional().default(""),
      otp: z
        .string()
        .trim()
        .regex(otpRegex, "Please enter a valid 6-digit OTP"),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }),
});

const loginSchema = z.object({
  body: z.object({
    mobileNumber: z
      .string()
      .trim()
      .regex(mobileRegex, "Please enter a valid 10-digit mobile number"),
    password: z.string().min(6, "Please enter your password"),
    otp: z
      .string()
      .trim()
      .regex(otpRegex, "Please enter the 6-digit OTP"),
  }),
});

const changePasswordSchema = z.object({
  body: z
    .object({
      newPassword: z
        .string()
        .min(6, "Password must be at least 6 characters long")
        .max(100, "Password is too long"),
      confirmNewPassword: z.string().min(6, "Confirm password is required"),
      otp: z
        .string()
        .trim()
        .regex(otpRegex, "Please enter the 6-digit verification OTP"),
    })
    .refine((data) => data.newPassword === data.confirmNewPassword, {
      message: "Passwords do not match",
      path: ["confirmNewPassword"],
    }),
});

const forgotPasswordSchema = z.object({
  body: z.object({
    mobileNumber: z
      .string()
      .trim()
      .regex(mobileRegex, "Please enter a valid 10-digit mobile number"),
  }),
});

const resetPasswordSchema = z.object({
  body: z
    .object({
      mobileNumber: z
        .string()
        .trim()
        .regex(mobileRegex, "Please enter a valid 10-digit mobile number"),
      otp: z.string().trim().regex(otpRegex, "Please enter the 6-digit OTP"),
      newPassword: z
        .string()
        .min(6, "Password must be at least 6 characters long")
        .max(100),
      confirmNewPassword: z.string().min(6),
    })
    .refine((data) => data.newPassword === data.confirmNewPassword, {
      message: "Passwords do not match",
      path: ["confirmNewPassword"],
    }),
});

module.exports = {
  sendOtpSchema,
  registerSchema,
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};
