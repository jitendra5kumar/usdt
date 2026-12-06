const mongoose = require("mongoose");

const orderPackageSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, "Package amount is required"],
      min: [1, "Amount must be positive"],
      index: true,
    },
    income: {
      type: Number,
      required: [true, "Commission income is required"],
      min: 0,
    },
    percent: {
      type: Number,
      required: [true, "Reward percentage is required"],
      min: 0,
      max: 100,
    },
    totalReturn: {
      type: Number,
      required: [true, "Total return is required"],
      min: 1,
    },
    paymentMethod: {
      type: String,
      default: "UPI",
      trim: true,
    },
    gameName: {
      type: String,
      default: "1win",
      trim: true,
    },
    expiryMinutes: {
      type: Number,
      default: 5,
      min: 1,
      max: 180,
    },
    expirySeconds: {
      type: Number,
      default: 30,
      min: 5,
      max: 3600,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

orderPackageSchema.index({ isActive: 1, sortOrder: 1, amount: 1 });

module.exports = mongoose.model("OrderPackage", orderPackageSchema);
