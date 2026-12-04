const mongoose = require("mongoose");

const commissionRecordSchema = new mongoose.Schema(
  {
    beneficiary: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sourceUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BuyOrder",
      required: true,
    },
    level: {
      type: Number,
      enum: [1, 2, 3],
      required: true,
      index: true,
    },
    ratePercent: {
      type: Number,
      required: true,
    },
    orderAmount: {
      type: Number,
      required: true,
    },
    commissionAmount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

commissionRecordSchema.index({ beneficiary: 1, level: 1, createdAt: -1 });
commissionRecordSchema.index({ beneficiary: 1, createdAt: -1 });

module.exports = mongoose.model("CommissionRecord", commissionRecordSchema);
