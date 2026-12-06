const { z } = require("zod");

const buyInrSchema = z.object({
  body: z
    .object({
      packageId: z.string().trim().optional(),
      amount: z.coerce
        .number()
        .int()
        .min(100, "Minimum INR order is ₹100")
        .max(500000, "Maximum INR order is ₹5,00,000")
        .optional(),
      percent: z.coerce.number().min(3).max(20).optional(),
      paymentMethod: z.string().trim().max(30).optional(),
      gameName: z.string().trim().max(60).optional(),
      utrOrTxHash: z.string().trim().max(120).optional(),
    })
    .refine((data) => Boolean(data.packageId || data.amount), {
      message: "Order package ID or valid INR amount is required",
    }),
});

const buyUsdtSchema = z.object({
  body: z.object({
    usdtAmount: z.coerce
      .number()
      .positive("Please enter a valid USDT amount")
      .max(1000000, "Amount exceeds maximum order limit"),
    utrOrTxHash: z.string().trim().max(120).optional(),
  }),
});

const listBuyOrdersSchema = z.object({
  query: z.object({
    status: z.enum(["All", "Confirming", "Completed", "Cancel"]).optional(),
    type: z.enum(["All", "INR", "USDT"]).optional(),
    search: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
});

const packageBodySchema = z.object({
  body: z.object({
    amount: z.coerce.number().positive("Amount must be positive"),
    percent: z.coerce.number().min(0).max(100),
    income: z.coerce.number().min(0).optional(),
    totalReturn: z.coerce.number().positive().optional(),
    paymentMethod: z.string().trim().optional().default("UPI"),
    gameName: z.string().trim().min(1).max(60).optional().default("1win"),
    expiryMinutes: z.coerce.number().int().min(1).max(180).optional().default(5),
    expirySeconds: z.coerce.number().int().min(5).max(3600).optional().default(30),
    isActive: z.boolean().optional().default(true),
    sortOrder: z.coerce.number().int().optional().default(0),
  }),
});

const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    status: z.enum(["Confirming", "Completed", "Cancel"]),
    utrOrTxHash: z.string().trim().max(120).optional(),
  }),
});

module.exports = {
  buyInrSchema,
  buyUsdtSchema,
  listBuyOrdersSchema,
  packageBodySchema,
  updateOrderStatusSchema,
};
