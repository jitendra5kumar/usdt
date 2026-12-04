const { z } = require("zod");

const adminUpdateUserSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    role: z.enum(["user", "admin"]).optional(),
    isVip: z.boolean().optional(),
    isVerified: z.boolean().optional(),
    balanceAdjustment: z.coerce.number().optional(),
    adjustmentReason: z.string().trim().max(160).optional(),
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
    maintenanceMode: z.boolean().optional().default(false),
  }),
});

module.exports = {
  adminUpdateUserSchema,
  updatePlatformSettingsSchema,
};
