const mongoose = require("mongoose");

const withdrawalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    bankAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BankAccount",
      required: true,
    },
    bankSnapshot: {
      bankName: { type: String, required: true },
      accountHolder: { type: String, required: true },
      accountNumber: { type: String, default: "" },
      accountNumberLast4: { type: String, required: true },
      ifscCode: { type: String, required: true },
      upiId: { type: String, required: true },
    },
    amount: {
      type: Number,
      required: [true, "Withdrawal amount is required"],
      min: [1, "Withdrawal amount must be greater than 0"],
    },
    fee: {
      type: Number,
      default: 0,
      min: 0,
    },
    netAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ["Pending", "Processing", "Completed", "Rejected"],
      default: "Pending",
      index: true,
    },
    processedAt: {
      type: Date,
      default: null,
    },
    remarks: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

withdrawalSchema.index({ user: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("Withdrawal", withdrawalSchema);
