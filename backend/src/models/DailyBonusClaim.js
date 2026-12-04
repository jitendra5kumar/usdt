const mongoose = require("mongoose");

const dailyBonusClaimSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    cycleDate: {
      type: String,
      required: true,
      trim: true,
    },
    currency: {
      type: String,
      enum: ["INR", "USDT"],
      required: true,
    },
    tierTarget: {
      type: Number,
      required: true,
    },
    rewardAmount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

dailyBonusClaimSchema.index(
  { user: 1, cycleDate: 1, currency: 1, tierTarget: 1 },
  { unique: true }
);

module.exports = mongoose.model("DailyBonusClaim", dailyBonusClaimSchema);
