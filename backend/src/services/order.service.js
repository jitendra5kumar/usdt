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
const {
  createRynppOrder,
  checkRynppOrderStatus,
  createCallbackOrderSignature,
  verifyCallbackSecret,
} = require("../utils/rynppGateway");

let cachedSettingsToken = { value: "", expiresAt: 0 };

const resolveRynppUserToken = async () => {
  // Prioritize RYNPP_USER_TOKEN from backend/.env directly (0ms RAM lookup)
  if (env.RYNPP_USER_TOKEN && env.RYNPP_USER_TOKEN.trim()) {
    return env.RYNPP_USER_TOKEN.trim();
  }
  if (cachedSettingsToken.expiresAt > Date.now()) {
    return cachedSettingsToken.value;
  }
  const settings = await PlatformSettings.getSingleton();
  const val = (settings.rynppUserToken && settings.rynppUserToken.trim()) || "";
  cachedSettingsToken = { value: val, expiresAt: Date.now() + 60 * 1000 };
  return val;
};

// 3-minute in-memory BuyOrder cache so GET /api/v1/orders/buy/:id responds in ~2ms
const recentBuyOrdersCache = new Map();
const RECENT_ORDER_TTL_MS = 3 * 60 * 1000;

const cacheBuyOrder = (orderDocOrObj) => {
  if (!orderDocOrObj || !orderDocOrObj._id) return orderDocOrObj;
  const plain =
    typeof orderDocOrObj.toObject === "function"
      ? orderDocOrObj.toObject()
      : { ...orderDocOrObj };
  recentBuyOrdersCache.set(String(plain._id), {
    order: plain,
    expiresAt: Date.now() + RECENT_ORDER_TTL_MS,
  });
  return plain;
};

const getCachedBuyOrder = (orderId, userId) => {
  const hit = recentBuyOrdersCache.get(String(orderId));
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    recentBuyOrdersCache.delete(String(orderId));
    return null;
  }
  if (userId && String(hit.order.user) !== String(userId)) {
    return null;
  }
  return hit.order;
};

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
    withdrawal: {
      minWithdrawalAmountInr: settings.minWithdrawalAmountInr ?? 100,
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
  cacheBuyOrder(order);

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

const generateInstantOrderNumber = (prefix = "ORD") => {
  const tsPart = String(Date.now()).slice(-7);
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${tsPart}${randPart}`;
};

const createInrBuyOrder = async ({
  userId,
  buyerUser = null,
  packageId,
  amount,
  percent,
  gameName,
  utrOrTxHash,
  paymentProofUrl,
  clientOrigin,
}) => {
  const hasValidPkgId =
    Boolean(packageId) && mongoose.Types.ObjectId.isValid(packageId);

  // Only hit DB for buyer or package if not already provided on req.user / req.body
  const [buyer, userToken, pkg] = await Promise.all([
    buyerUser && buyerUser.mobileNumber
      ? Promise.resolve(buyerUser)
      : User.findById(userId).select("uid username mobileNumber").lean(),
    resolveRynppUserToken(),
    !amount && hasValidPkgId
      ? OrderPackage.findOne({ _id: packageId, isActive: true }).lean()
      : Promise.resolve(null),
  ]);

  if (!buyer) {
    throw new AppError("User account not found", 404);
  }

  if (!userToken) {
    throw new AppError(
      "Payment gateway user_token is not configured. Please add Rynpp User Token in Admin Dashboard → Platform Settings (or RYNPP_USER_TOKEN in backend/.env).",
      400
    );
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

  const orderMongoId = new mongoose.Types.ObjectId();
  const orderNumber = generateInstantOrderNumber("ORD");
  const gatewayOrderId = `${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
  const expiresAt = new Date(Date.now() + validityMinutes * 60 * 1000);
  const initialSignature = createCallbackOrderSignature({
    secret: env.RYNPAY_CALLBACK_SECRET,
    orderId: gatewayOrderId,
    amount: finalAmount,
  });

  const baseClientUrl = (
    clientOrigin ||
    env.CLIENT_URL.split(",")[0] ||
    "http://localhost:3000"
  )
    .trim()
    .replace(/\/+$/, "");
  const redirectUrl = `${baseClientUrl}/payment-callback?orderId=${orderMongoId.toString()}`;

  // Fire Rynpp create-order (over pre-warmed HTTP/2 socket) AND MongoDB BuyOrder.create IN PARALLEL at t = 0ms!
  const [gatewayResponse, createdDoc] = await Promise.all([
    createRynppOrder({
      createOrderUrl: env.RYNPP_CREATE_ORDER_URL,
      customerMobile: buyer.mobileNumber,
      userToken,
      callbackSecret: env.RYNPAY_CALLBACK_SECRET,
      amount: finalAmount,
      orderId: gatewayOrderId,
      redirectUrl,
      remark1: finalGameName || "YayaPay INR Order",
      remark2: `${buyer.uid}-${orderNumber}`,
    }).catch((err) => ({
      success: false,
      message: `Unable to reach payment gateway: ${
        err.message || "Network error"
      }`,
    })),
    BuyOrder.create({
      _id: orderMongoId,
      user: userId,
      orderNumber,
      type: "INR",
      package: hasValidPkgId ? packageId : pkg ? pkg._id : null,
      gameName: finalGameName,
      amount: finalAmount,
      inrEquivalent: finalAmount,
      rate: 1,
      income: finalIncome,
      percent: finalPercent,
      totalReturn: finalTotalReturn,
      gatewayOrderId,
      providerOrderId: gatewayOrderId,
      paymentUrl: null,
      gatewayError: null,
      callbackSignature: initialSignature || null,
      utrOrTxHash: utrOrTxHash || null,
      paymentProofUrl: paymentProofUrl || null,
      status: "Confirming",
      expiresAt,
    }),
  ]);

  if (!gatewayResponse || !gatewayResponse.success || !gatewayResponse.paymentUrl) {
    const errMsg =
      (gatewayResponse && gatewayResponse.message) ||
      "Payment gateway rejected create-order request";
    // Clean up cancelled failed order in background without blocking error response
    BuyOrder.deleteOne({ _id: orderMongoId }).catch(() => {});
    recentBuyOrdersCache.delete(orderMongoId.toString());
    throw new AppError(errMsg, 502);
  }

  const finalSentOrderId = gatewayResponse.sentOrderId || gatewayOrderId;
  const finalProviderId = gatewayResponse.orderId || finalSentOrderId;
  const finalSig = gatewayResponse.callbackSignature || initialSignature || null;

  const readyOrder = {
    ...createdDoc.toObject(),
    gatewayOrderId: finalSentOrderId,
    providerOrderId: finalProviderId,
    paymentUrl: gatewayResponse.paymentUrl,
    callbackSignature: finalSig,
    gatewayError: null,
  };

  // Cache in memory immediately so GET /api/v1/orders/buy/:id responds in ~2ms!
  cacheBuyOrder(readyOrder);

  // Persist paymentUrl to MongoDB asynchronously in background (saves ~300ms Atlas round-trip)
  BuyOrder.updateOne(
    { _id: orderMongoId },
    {
      $set: {
        gatewayOrderId: finalSentOrderId,
        providerOrderId: finalProviderId,
        paymentUrl: gatewayResponse.paymentUrl,
        callbackSignature: finalSig,
        gatewayError: null,
      },
    }
  ).catch((err) => {
    console.error("[BuyOrder] Background paymentUrl update failed:", err.message);
  });

  return readyOrder;
};

const getUserBuyOrderById = async ({ orderId, userId }) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new AppError("Invalid order ID", 400);
  }

  // Instant ~2ms RAM hit for recently created / active orders
  const cached = getCachedBuyOrder(orderId, userId);
  if (cached) {
    return cached;
  }

  const order = await BuyOrder.findOne({ _id: orderId, user: userId }).lean();
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  return cacheBuyOrder(order);
};

const verifyInrGatewayOrder = async ({ orderId, userId = null }) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new AppError("Invalid order ID", 400);
  }

  const filter = userId ? { _id: orderId, user: userId } : { _id: orderId };
  const order = await BuyOrder.findOne(filter);
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  if (order.status !== "Confirming") {
    return {
      order,
      gatewayStatus: order.status === "Completed" ? "COMPLETED" : "CANCELLED",
      message: `Order is already ${order.status}`,
    };
  }

  const userToken = await resolveRynppUserToken();
  if (!userToken || !order.gatewayOrderId || !order.paymentUrl) {
    return {
      order,
      gatewayStatus: "PENDING",
      message: "Awaiting payment confirmation",
    };
  }

  try {
    const statusRes = await checkRynppOrderStatus({
      statusUrl: env.RYNPP_CHECK_STATUS_URL,
      userToken,
      orderId: order.gatewayOrderId,
    });

    if (statusRes.txnStatus === "COMPLETED") {
      if (statusRes.utr && !order.utrOrTxHash) {
        order.utrOrTxHash = statusRes.utr;
        await order.save();
      }
      try {
        const settled = await settleOrderInternal(order._id);
        return {
          order: settled,
          gatewayStatus: "COMPLETED",
          message: "Payment verified & credited to your wallet!",
        };
      } catch {
        const refreshed = await BuyOrder.findById(order._id);
        return {
          order: refreshed || order,
          gatewayStatus: "COMPLETED",
          message: "Order already settled",
        };
      }
    }

    return {
      order,
      gatewayStatus: statusRes.txnStatus,
      message: statusRes.message || "Payment is still confirming",
    };
  } catch {
    return {
      order,
      gatewayStatus: "PENDING",
      message: "Unable to verify gateway status right now",
    };
  }
};

const handleRynppWebhook = async (
  payload = {},
  { headers = {}, query = {}, rawBody = "" } = {}
) => {
  const incomingOrderId =
    payload.order_id ||
    payload.orderId ||
    (payload.result && payload.result.orderId) ||
    (payload.data && payload.data.orderId);

  if (!incomingOrderId) {
    return { responseType: "text", body: "ok1" };
  }

  const cleanOrderId = String(incomingOrderId).trim();
  const order = await BuyOrder.findOne({
    $or: [
      { gatewayOrderId: cleanOrderId },
      { providerOrderId: cleanOrderId },
      { orderNumber: cleanOrderId },
    ],
  });

  if (!order) {
    return { responseType: "text", body: "ok1" };
  }

  // Verify callback authenticity using RYNPAY_CALLBACK_SECRET from backend/.env
  const sigCheck = verifyCallbackSecret({
    secret: env.RYNPAY_CALLBACK_SECRET,
    headers,
    query,
    payload,
    rawBody,
    expectedOrderSignature: order.callbackSignature || "",
  });

  if (!sigCheck.valid) {
    return { responseType: "text", body: "ok1" };
  }

  const rawStatus = String(payload.status || "")
    .trim()
    .toUpperCase();
  const utr = payload.utr ? String(payload.utr).trim() : null;
  const upiid = payload.upiid ? String(payload.upiid).trim() : null;
  const paidAmount =
    payload.amount !== undefined && payload.amount !== ""
      ? Number(payload.amount)
      : null;

  if (rawStatus === "SUCCESS") {
    // Ensure paid amount (when provided) matches the order amount
    if (
      paidAmount !== null &&
      !Number.isNaN(paidAmount) &&
      Math.round(paidAmount) !== Math.round(order.amount)
    ) {
      return { responseType: "text", body: "ok1" };
    }

    if (utr || upiid) {
      if (utr) order.utrOrTxHash = utr;
      if (upiid) order.payerUpiId = upiid;
      await order.save();
      cacheBuyOrder(order);
    }

    if (order.status === "Confirming") {
      try {
        await settleOrderInternal(order._id);
      } catch {
        // Already settled concurrently — idempotent success
      }
    }

    return {
      responseType: "json",
      body: {
        status: true,
        message: "Order processed successfully",
      },
    };
  }

  if (
    rawStatus === "FAILED" ||
    rawStatus === "FAILURE" ||
    rawStatus === "CANCELLED"
  ) {
    if (order.status === "Confirming") {
      order.status = "Cancel";
      order.cancelledAt = new Date();
      if (utr && !order.utrOrTxHash) order.utrOrTxHash = utr;
      if (upiid && !order.payerUpiId) order.payerUpiId = upiid;
      await order.save();
      cacheBuyOrder(order);
    }

    return {
      responseType: "json",
      body: {
        status: false,
        message: "Transaction failed",
      },
    };
  }

  // Status is not SUCCESS (e.g. PENDING) -> respond with plain text "ok1" per Rynpp spec
  return { responseType: "text", body: "ok1" };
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
  cacheBuyOrder(order);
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
    cacheBuyOrder(order);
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
  getUserBuyOrderById,
  verifyInrGatewayOrder,
  handleRynppWebhook,
  createUsdtBuyOrder,
  listUserBuyOrders,
  cancelUserBuyOrder,
  confirmUserBuyOrderPayment,
  adminUpdateOrderStatus,
};
