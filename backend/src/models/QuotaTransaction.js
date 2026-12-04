const mongoose = require("mongoose");

const quotaTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        "registration",
        "newbie_bonus",
        "daily_bonus",
        "buy_settlement",
        "withdrawal",
        "withdrawal_refund",
        "commission",
        "admin_adjustment",
      ],
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["credit", "debit"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      enum: ["INR", "USDT"],
      default: "INR",
    },
    balanceAfter: {
      type: Number,
      required: true,
      min: 0,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

quotaTransactionSchema.index({ user: 1, createdAt: -1 });
quotaTransactionSchema.index({ user: 1, category: 1, createdAt: -1 });

module.exports = mongoose.model("QuotaTransaction", quotaTransactionSchema);
