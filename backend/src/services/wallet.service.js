const User = require("../models/User");
const BuyOrder = require("../models/BuyOrder");
const QuotaTransaction = require("../models/QuotaTransaction");
const Withdrawal = require("../models/Withdrawal");
const AppError = require("../utils/AppError");
const { getPeriodRange } = require("../utils/dateRange");

const computeProfitForRange = async (userId, start, end) => {
  const dateFilter = start && end ? { createdAt: { $gte: start, $lt: end } } : {};

  const [orderAgg, bonusAndCommAgg] = await Promise.all([
    BuyOrder.aggregate([
      {
        $match: {
          user: userId,
          status: "Completed",
          ...(start && end ? { completedAt: { $gte: start, $lt: end } } : {}),
        },
      },
      {
        $group: {
          _id: null,
          orderIncome: { $sum: "$income" },
          inrVolume: {
            $sum: { $cond: [{ $eq: ["$type", "INR"] }, "$amount", 0] },
          },
          usdtVolume: {
            $sum: { $cond: [{ $eq: ["$type", "USDT"] }, "$amount", 0] },
          },
        },
      },
    ]),
    QuotaTransaction.aggregate([
      {
        $match: {
          user: userId,
          type: "credit",
          category: { $in: ["newbie_bonus", "daily_bonus", "commission"] },
          ...dateFilter,
        },
      },
      {
        $group: {
          _id: null,
          extraProfit: { $sum: "$amount" },
        },
      },
    ]),
  ]);

  const orderStats = orderAgg[0] || { orderIncome: 0, inrVolume: 0, usdtVolume: 0 };
  const bonusStats = bonusAndCommAgg[0] || { extraProfit: 0 };

  return {
    inrAmount: Number(orderStats.inrVolume.toFixed(2)),
    usdtAmount: Number(orderStats.usdtVolume.toFixed(2)),
    profitAmount: Number((orderStats.orderIncome + bonusStats.extraProfit).toFixed(2)),
  };
};

const getWalletSummary = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const { start, end } = getPeriodRange("Today");
  const todayMetrics = await computeProfitForRange(user._id, start, end);

  return {
    user: user.toJSON(),
    tcoinBalance: Number(user.tcoinBalance.toFixed(2)),
    usdtBalance: Number(user.usdtBalance.toFixed(2)),
    totalEarnings: Number(user.totalEarnings.toFixed(2)),
    todayProfit: todayMetrics.profitAmount,
  };
};

const getWalletStatistics = async (userId, period = "Today") => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const { start, end } = getPeriodRange(period);
  const metrics = await computeProfitForRange(user._id, start, end);

  const withdrawMatch = {
    user: user._id,
    status: { $in: ["Pending", "Completed"] },
    ...(start && end ? { createdAt: { $gte: start, $lt: end } } : {}),
  };

  const withdrawAgg = await Withdrawal.aggregate([
    { $match: withdrawMatch },
    { $group: { _id: null, totalWithdrawn: { $sum: "$amount" } } },
  ]);

  return {
    period,
    inrAmount: metrics.inrAmount,
    usdtAmount: metrics.usdtAmount,
    profitAmount: metrics.profitAmount,
    withdrawnAmount: Number((withdrawAgg[0]?.totalWithdrawn || 0).toFixed(2)),
  };
};

const getQuotaHistory = async (userId, { page = 1, limit = 20 }) => {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    QuotaTransaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    QuotaTransaction.countDocuments({ user: userId }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const updateProfile = async (userId, { username }) => {
  const trimmed = username.trim();

  const duplicate = await User.findOne({
    _id: { $ne: userId },
    username: { $regex: new RegExp(`^${trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
  });

  if (duplicate) {
    throw new AppError("Username is already taken", 409);
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    { $set: { username: trimmed } },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError("User not found", 404);
  }

  return updated.toJSON();
};

module.exports = {
  getWalletSummary,
  getWalletStatistics,
  getQuotaHistory,
  updateProfile,
};
