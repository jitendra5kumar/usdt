const { z } = require("zod");

const createWithdrawalSchema = z.object({
  body: z.object({
    amount: z.coerce
      .number()
      .positive("Please enter a valid withdrawal amount"),
    bankAccountId: z.string().trim().optional(),
  }),
});

const listWithdrawalsSchema = z.object({
  query: z.object({
    status: z
      .enum(["All", "Pending", "Processing", "Completed", "Rejected"])
      .optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
});

const updateWithdrawalStatusSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    status: z.enum(["Processing", "Completed", "Rejected"]),
    remarks: z.string().trim().max(300).optional(),
  }),
});

module.exports = {
  createWithdrawalSchema,
  listWithdrawalsSchema,
  updateWithdrawalStatusSchema,
};
