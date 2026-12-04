const { z } = require("zod");

const createBankAccountSchema = z.object({
  body: z.object({
    bankName: z
      .string()
      .trim()
      .min(2, "Please select a valid bank")
      .max(100),
    accountHolder: z
      .string()
      .trim()
      .min(2, "Please enter Account Holder Name")
      .max(100),
    accountNumber: z
      .string()
      .trim()
      .regex(/^\d{8,20}$/, "Please enter a valid Bank Account Number (8-20 digits)"),
    ifscCode: z
      .string()
      .trim()
      .toUpperCase()
      .min(6, "Please enter a valid IFSC Code")
      .max(15),
    upiId: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[\w.-]+@[\w.-]+$/, "Please enter a valid UPI ID (e.g. name@upi)"),
    isPrimary: z.boolean().optional(),
  }),
});

module.exports = {
  createBankAccountSchema,
};
