const mongoose = require("mongoose");
const env = require("../config/env");

const platformSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "global",
      unique: true,
      index: true,
    },
    usdtBaseRateInr: {
      type: Number,
      required: true,
      default: () => env.USDT_BASE_RATE_INR,
      min: 1,
    },
    usdtBonusPerUnitInr: {
      type: Number,
      required: true,
      default: () => env.USDT_BONUS_PER_UNIT_INR,
      min: 0,
    },
    trc20Address: {
      type: String,
      required: true,
      trim: true,
      default: () => env.PLATFORM_TRC20_ADDRESS,
    },
    depositValidityMinutes: {
      type: Number,
      required: true,
      default: 15,
      min: 1,
      max: 180,
    },
    inrRewardRateRange: {
      type: String,
      required: true,
      trim: true,
      default: "3.5%~10%",
    },
    inrSamplePay: {
      type: Number,
      required: true,
      default: 10000,
      min: 100,
    },
    inrSampleReceive: {
      type: Number,
      required: true,
      default: 11000,
      min: 100,
    },
    minWithdrawalAmountInr: {
      type: Number,
      required: true,
      default: 100,
      min: 1,
    },
    rynppUserToken: {
      type: String,
      trim: true,
      default: () => env.RYNPP_USER_TOKEN || "",
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

platformSettingsSchema.statics.getSingleton = async function getSingleton() {
  let doc = await this.findOne({ key: "global" });
  if (!doc) {
    doc = await this.create({ key: "global" });
  }
  return doc;
};

module.exports = mongoose.model("PlatformSettings", platformSettingsSchema);
