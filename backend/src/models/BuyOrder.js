const mongoose = require("mongoose");

const buyOrderSchema = new mongoose.Schema(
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
    type: {
      type: String,
      enum: ["INR", "USDT"],
      required: true,
      index: true,
    },
    package: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "OrderPackage",
      default: null,
    },
    gameName: {
      type: String,
      trim: true,
      default: null,
    },
    amount: {
      type: Number,
      required: true,
      min: [1, "Order amount must be at least 1"],
    },
    inrEquivalent: {
      type: Number,
      required: true,
      min: 1,
    },
    rate: {
      type: Number,
      default: 1,
    },
    income: {
      type: Number,
      required: true,
      min: 0,
    },
    percent: {
      type: Number,
      required: true,
      min: 0,
    },
    totalReturn: {
      type: Number,
      required: true,
      min: 1,
    },
    depositAddress: {
      type: String,
      default: null,
    },
    gatewayOrderId: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    providerOrderId: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    paymentUrl: {
      type: String,
      trim: true,
      default: null,
    },
    gatewayError: {
      type: String,
      trim: true,
      default: null,
    },
    callbackSignature: {
      type: String,
      trim: true,
      default: null,
    },
    payerUpiId: {
      type: String,
      trim: true,
      default: null,
    },
    utrOrTxHash: {
      type: String,
      trim: true,
      default: null,
    },
    paymentProofUrl: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ["Confirming", "Completed", "Cancel"],
      default: "Confirming",
      index: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

buyOrderSchema.index({ user: 1, status: 1, createdAt: -1 });
buyOrderSchema.index({ user: 1, type: 1, createdAt: -1 });
buyOrderSchema.index({ user: 1, status: 1, completedAt: -1 });

module.exports = mongoose.model("BuyOrder", buyOrderSchema);
