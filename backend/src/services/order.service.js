const mongoose = require("mongoose");
const OrderPackage = require("../models/OrderPackage");
const BuyOrder = require("../models/BuyOrder");
const User = require("../models/User");
const QuotaTransaction = require("../models/QuotaTransaction");
const CommissionRecord = require("../models/CommissionRecord");
const PlatformSettings = require("../models/PlatformSettings");
const env = require("../config/env");
const AppError = require("../utils/AppError");
const { generateOrderNumber } = require("../utils/generators");

const getMarketOverview = async () => {
  const settings = await PlatformSettings.getSingleton();
  const baseRate = settings.usdtBaseRateInr ?? env.USDT_BASE_RATE_INR;
  const bonusPerUsdt = settings.usdtBonusPerUnitInr ?? env.USDT_BONUS_PER_UNIT_INR;
  const platformPrice = baseRate + bonusPerUsdt;
  const profitPercent = Math.round((bonusPerUsdt / baseRate) * 100);

  return {
    usdt: {
      binancePriceInr: baseRate,
      platformPriceInr: platformPrice,
      bonusPerUsdtInr: bonusPerUsdt,
      profitPercent,
      trc20Address: settings.trc20Address || env.PLATFORM_TRC20_ADDRESS,
      validityMinutes: settings.depositValidityMinutes || 15,
    },
    inr: {
      rewardRateRange: settings.inrRewardRateRange || "3.5%~10%",
      samplePay: settings.inrSamplePay ?? 10000,
      sampleReceive: settings.inrSampleReceive ?? 11000,
    },
  };
};

const listPackages = async ({ range = "All", includeInactive = false }) => {
  const filter = includeInactive ? {} : { isActive: true };

  if (range === "500 - 1000") {
    filter.amount = { $gte: 500, $lte: 1000 };
  } else if (range === "1000 - 5000") {
    filter.amount = { $gt: 1000, $lte: 5000 };
  } else if (range === "5000+") {
    filter.amount = { $gt: 5000 };
  }

  return OrderPackage.find(filter).sort({ sortOrder: 1, createdAt: 1 });
};

const createPackage = async (payload) => {
  const income =
    payload.income !== undefined
      ? payload.income
      : Math.round((payload.amount * payload.percent) / 100);
  const totalReturn =
    payload.totalReturn !== undefined ? payload.totalReturn : payload.amount + income;

  return OrderPackage.create({
    ...payload,
    income,
    totalReturn,
  });
};

const updatePackage = async (id, payload) => {
  const pkg = await OrderPackage.findById(id);
  if (!pkg) {
    throw new AppError("Order package not found", 404);
  }

  const amount = payload.amount ?? pkg.amount;
  const percent = payload.percent ?? pkg.percent;
  const income =
    payload.income !== undefined ? payload.income : Math.round((amount * percent) / 100);
  const totalReturn =
    payload.totalReturn !== undefined ? payload.totalReturn : amount + income;

  Object.assign(pkg, payload, { amount, percent, income, totalReturn });
  await pkg.save();
  return pkg;
};

const deletePackage = async (id) => {
  const pkg = await OrderPackage.findByIdAndDelete(id);
  if (!pkg) {
    throw new AppError("Order package not found", 404);
  }
  return pkg;
};

const createUniqueOrderNumber = async (prefix = "ORD") => {
  for (let i = 0; i < 8; i += 1) {
    const orderNumber = generateOrderNumber(prefix);
    const exists = await BuyOrder.exists({ orderNumber });
    if (!exists) return orderNumber;
  }
  return `${prefix}-${Date.now()}`;
};

const distributeReferralCommissions = async (buyer, order) => {
  const tiers = [
    { userId: buyer.referredBy, level: 1, ratePercent: 10 },
    { userId: buyer.referrerLevel2, level: 2, ratePercent: 5 },
    { userId: buyer.referrerLevel3, level: 3, ratePercent: 2 },
  ];

  for (const tier of tiers) {
    if (!tier.userId) continue;

    // Rebate based on order income/profit pool (or 10%/5%/2% of order income; min 1 INR if positive)
    const rawCommission = Number(((order.income * tier.ratePercent) / 100).toFixed(2));
    if (rawCommission <= 0) continue;

    const updatedBeneficiary = await User.findByIdAndUpdate(
      tier.userId,
      {
        $inc: {
          tcoinBalance: rawCommission,
          totalEarnings: rawCommission,
          totalCommission: rawCommission,
        },
      },
      { new: true }
    );

    if (!updatedBeneficiary) continue;

    await CommissionRecord.create({
      beneficiary: updatedBeneficiary._id,
      sourceUser: buyer._id,
      order: order._id,
      level: tier.level,
      ratePercent: tier.ratePercent,
      orderAmount: order.inrEquivalent,
      commissionAmount: rawCommission,
    });

    await QuotaTransaction.create({
      user: updatedBeneficiary._id,
      title: `Level ${tier.level} Referral Rebate (${buyer.uid})`,
      category: "commission",
      type: "credit",
      amount: rawCommission,
      currency: "INR",
      balanceAfter: Number(updatedBeneficiary.tcoinBalance.toFixed(2)),
      referenceId: order._id,
    });
  }
};

const settleOrderInternal = async (orderId) => {
  const order = await BuyOrder.findOneAndUpdate(
    { _id: orderId, status: "Confirming" },
    { $set: { status: "Completed", completedAt: new Date() } },
    { new: true }
  );

  if (!order) {
    throw new AppError("Order not found or already processed", 400);
  }

  const updateFields = {
    tcoinBalance: order.totalReturn,
    totalEarnings: order.income,
  };
  if (order.type === "USDT") {
    updateFields.usdtBalance = order.amount;
  }

  const updatedUser = await User.findByIdAndUpdate(
    order.user,
    { $inc: updateFields },
    { new: true }
  );

  if (updatedUser) {
    await QuotaTransaction.create({
      user: updatedUser._id,
      title:
        order.type === "INR"
          ? `INR Buy Settlement (${order.orderNumber})`
          : `USDT Recharge Settlement (${order.amount} U)`,
      category: "buy_settlement",
      type: "credit",
      amount: order.totalReturn,
      currency: "INR",
      balanceAfter: Number(updatedUser.tcoinBalance.toFixed(2)),
      referenceId: order._id,
    });

    await distributeReferralCommissions(updatedUser, order);
  }

  return order;
};

const createInrBuyOrder = async ({
  userId,
  packageId,
  amount,
  percent,
  gameName,
  utrOrTxHash,
  paymentProofUrl,
}) => {
  let pkg = null;
  if (packageId && mongoose.Types.ObjectId.isValid(packageId)) {
    pkg = await OrderPackage.findOne({ _id: packageId, isActive: true });
  }

  if (!pkg && !amount) {
    throw new AppError("Selected INR order is unavailable", 404);
  }

  const finalAmount = amount ? Math.round(Number(amount)) : pkg.amount;
  const defaultPct = finalAmount > 15000 ? 8 : finalAmount > 5000 ? 9 : 10;
  const finalPercent =
    percent !== undefined
      ? Math.min(10, Math.max(3.5, Number(percent)))
      : pkg
      ? pkg.percent
      : defaultPct;
  const finalIncome =
    !amount && pkg
      ? pkg.income
      : Math.round((finalAmount * finalPercent) / 100);
  const finalTotalReturn = finalAmount + finalIncome;
  const finalGameName = gameName || (pkg && pkg.gameName) || null;
  const validityMinutes = (pkg && pkg.expiryMinutes) || 15;

  const orderNumber = await createUniqueOrderNumber("ORD");
  const expiresAt = new Date(Date.now() + validityMinutes * 60 * 1000);

  const order = await BuyOrder.create({
    user: userId,
    orderNumber,
    type: "INR",
    package: pkg ? pkg._id : null,
    gameName: finalGameName,
    amount: finalAmount,
    inrEquivalent: finalAmount,
    rate: 1,
    income: finalIncome,
    percent: finalPercent,
    totalReturn: finalTotalReturn,
    utrOrTxHash: utrOrTxHash || null,
    paymentProofUrl: paymentProofUrl || null,
    status: "Confirming",
    expiresAt,
  });

  return order;
};

const createUsdtBuyOrder = async ({ userId, usdtAmount, utrOrTxHash, paymentProofUrl }) => {
  const settings = await PlatformSettings.getSingleton();
  const baseRate = settings.usdtBaseRateInr ?? env.USDT_BASE_RATE_INR;
  const bonusPerUsdt = settings.usdtBonusPerUnitInr ?? env.USDT_BONUS_PER_UNIT_INR;
  const validityMinutes = settings.depositValidityMinutes || 15;
  const depositAddr = settings.trc20Address || env.PLATFORM_TRC20_ADDRESS;

  const inrEquivalent = Number((usdtAmount * baseRate).toFixed(2));
  const income = Number((usdtAmount * bonusPerUsdt).toFixed(2));
  const totalReturn = Number((inrEquivalent + income).toFixed(2));
  const percent = Math.round((bonusPerUsdt / baseRate) * 100);

  const orderNumber = await createUniqueOrderNumber("ORD");
  const expiresAt = new Date(Date.now() + validityMinutes * 60 * 1000);

  const order = await BuyOrder.create({
    user: userId,
    orderNumber,
    type: "USDT",
    amount: usdtAmount,
    inrEquivalent,
    rate: baseRate,
    income,
    percent,
    totalReturn,
    depositAddress: depositAddr,
    utrOrTxHash: utrOrTxHash || null,
    paymentProofUrl: paymentProofUrl || null,
    status: "Confirming",
    expiresAt,
  });

  return order;
};

const listUserBuyOrders = async (
  userId,
  { status = "All", type = "All", search = "", page = 1, limit = 20 }
) => {
  const query = { user: userId };

  if (status && status !== "All") {
    query.status = status;
  }
  if (type && type !== "All") {
    query.type = type;
  }
  if (search) {
    query.orderNumber = {
      $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    BuyOrder.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    BuyOrder.countDocuments(query),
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

const cancelUserBuyOrder = async ({ orderId, userId }) => {
  const order = await BuyOrder.findOneAndUpdate(
    { _id: orderId, user: userId, status: "Confirming" },
    { $set: { status: "Cancel", cancelledAt: new Date() } },
    { new: true }
  );

  if (!order) {
    throw new AppError("Only confirming orders can be cancelled", 400);
  }
  return order;
};

const confirmUserBuyOrderPayment = async ({ orderId, userId, utrOrTxHash, paymentProofUrl }) => {
  const order = await BuyOrder.findOne({ _id: orderId, user: userId });
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  if (order.status !== "Confirming") {
    throw new AppError(`Order is already ${order.status}`, 400);
  }

  if (utrOrTxHash) order.utrOrTxHash = utrOrTxHash;
  if (paymentProofUrl) order.paymentProofUrl = paymentProofUrl;
  await order.save();

  return settleOrderInternal(order._id);
};

const adminUpdateOrderStatus = async ({ orderId, status, utrOrTxHash }) => {
  const order = await BuyOrder.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  if (status === "Completed") {
    if (utrOrTxHash) {
      order.utrOrTxHash = utrOrTxHash;
      await order.save();
    }
    return settleOrderInternal(order._id);
  }

  if (status === "Cancel") {
    if (order.status !== "Confirming") {
      throw new AppError("Cannot cancel an already processed order", 400);
    }
    order.status = "Cancel";
    order.cancelledAt = new Date();
    await order.save();
    return order;
  }

  return order;
};

module.exports = {
  getMarketOverview,
  listPackages,
  createPackage,
  updatePackage,
  deletePackage,
  createInrBuyOrder,
  createUsdtBuyOrder,
  listUserBuyOrders,
  cancelUserBuyOrder,
  confirmUserBuyOrderPayment,
  adminUpdateOrderStatus,
};
