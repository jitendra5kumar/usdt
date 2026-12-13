const { z } = require("zod");

const adminCreateUserSchema = z.object({
  body: z.object({
    mobileNumber: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Please enter a valid 10-digit mobile number"),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(100),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(30)
      .optional(),
    role: z.enum(["user", "admin"]).default("user"),
    isVip: z.boolean().optional().default(true),
  }),
});

const adminUpdateUserSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(30)
      .optional(),
    mobileNumber: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Please enter a valid 10-digit mobile number")
      .optional(),
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters")
      .max(100)
      .optional(),
    role: z.enum(["user", "admin"]).optional(),
    isVip: z.boolean().optional(),
    isVerified: z.boolean().optional(),
    isBlocked: z.boolean().optional(),
    needWithdrawAmount: z.coerce.number().min(0).max(10000000).optional(),
    balanceAdjustment: z.coerce.number().optional(),
    adjustmentReason: z.string().trim().max(160).optional(),
  }),
});

const adminBankAccountSchema = z.object({
  body: z.object({
    bankName: z.string().trim().min(2, "Bank name is required").max(100),
    accountHolder: z
      .string()
      .trim()
      .min(2, "Account holder name is required")
      .max(100),
    accountNumber: z
      .string()
      .trim()
      .regex(/^\d{8,20}$/, "Account number must be 8 to 20 digits"),
    ifscCode: z
      .string()
      .trim()
      .toUpperCase()
      .min(6, "Valid IFSC code is required")
      .max(15),
    upiId: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[\w.-]+@[\w.-]+$/, "Valid UPI ID is required"),
    isPrimary: z.boolean().optional(),
  }),
});

const updatePlatformSettingsSchema = z.object({
  body: z.object({
    usdtBaseRateInr: z.coerce.number().min(1).max(100000),
    usdtBonusPerUnitInr: z.coerce.number().min(0).max(100000),
    trc20Address: z.string().trim().min(10).max(120),
    depositValidityMinutes: z.coerce.number().int().min(1).max(180),
    inrRewardRateRange: z.string().trim().min(1).max(40),
    inrSamplePay: z.coerce.number().min(100),
    inrSampleReceive: z.coerce.number().min(100),
    minWithdrawalAmountInr: z.coerce
      .number()
      .min(1, "Global minimum withdrawal must be at least ₹1")
      .max(10000000)
      .optional()
      .default(100),
    rynppUserToken: z.string().trim().max(200).optional().default(""),
    maintenanceMode: z.boolean().optional().default(false),
  }),
});

module.exports = {
  adminCreateUserSchema,
  adminUpdateUserSchema,
  adminBankAccountSchema,
  updatePlatformSettingsSchema,
};
