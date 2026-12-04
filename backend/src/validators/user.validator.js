const { z } = require("zod");

const updateProfileSchema = z.object({
  body: z.object({
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(30, "Username must not exceed 30 characters")
      .regex(
        /^[a-zA-Z0-9_.-]+$/,
        "Username can only contain letters, numbers, underscores, dots or hyphens"
      ),
  }),
});

const statsQuerySchema = z.object({
  query: z.object({
    period: z
      .enum(["Today", "Yesterday", "This Week", "All Time"])
      .optional()
      .default("Today"),
  }),
});

const dailyBonusClaimSchema = z.object({
  body: z.object({
    currency: z.enum(["INR", "USDT"]),
  }),
});

module.exports = {
  updateProfileSchema,
  statsQuerySchema,
  dailyBonusClaimSchema,
};
