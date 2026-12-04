const User = require("../models/User");
const BuyOrder = require("../models/BuyOrder");
const Withdrawal = require("../models/Withdrawal");
const OrderPackage = require("../models/OrderPackage");
const BroadcastMessage = require("../models/BroadcastMessage");
const Article = require("../models/Article");
const QuotaTransaction = require("../models/QuotaTransaction");
const PlatformSettings = require("../models/PlatformSettings");
const AppError = require("../utils/AppError");
const { getPeriodRange } = require("../utils/dateRange");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getDashboardOverview = async () => {
  const { start: startOfToday } = getPeriodRange("Today");

  const sevenDaysAgo = new Date(startOfToday);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [
    totalUsers,
    todaySignups,
    vipUsers,
    userBalancesAgg,
    buyOrdersAgg,
    pendingBuyCount,
    withdrawalsAgg,
    pendingWithdrawalsAgg,
    dailyBuyTrend,
    dailyWithdrawTrend,
    recentBuyOrders,
    recentWithdrawals,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: startOfToday } }),
    User.countDocuments({ isVip: true }),
    User.aggregate([
      {
        $group: {
          _id: null,
          totalTcoinLiability: { $sum: "$tcoinBalance" },
          totalCommissionsPaid: { $sum: "$totalCommission" },
        },
      },
    ]),
    BuyOrder.aggregate([
      { $match: { status: "Completed" } },
      {
        $group: {
          _id: null,
          completedOrdersCount: { $sum: 1 },
          totalInrDepositVolume: { $sum: "$inrEquivalent" },
          totalInrTypeVolume: {
            $sum: { $cond: [{ $eq: ["$type", "INR"] }, "$amount", 0] },
          },
          totalUsdtUnits: {
            $sum: { $cond: [{ $eq: ["$type", "USDT"] }, "$amount", 0] },
          },
          totalOrderIncomePaid: { $sum: "$income" },
        },
      },
    ]),
    BuyOrder.countDocuments({ status: "Confirming" }),
    Withdrawal.aggregate([
      { $match: { status: "Completed" } },
      {
        $group: {
          _id: null,
          completedWithdrawalsCount: { $sum: 1 },
          totalPayoutAmount: { $sum: "$netAmount" },
        },
      },
    ]),
    Withdrawal.aggregate([
      { $match: { status: "Pending" } },
      {
        $group: {
          _id: null,
          pendingCount: { $sum: 1 },
          pendingAmount: { $sum: "$netAmount" },
        },
      },
    ]),
    BuyOrder.aggregate([
      {
        $match: {
          status: "Completed",
          completedAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$completedAt" },
          },
          depositsInr: { $sum: "$inrEquivalent" },
          ordersCount: { $sum: 1 },
        },
      },
    ]),
    Withdrawal.aggregate([
      {
        $match: {
          status: { $in: ["Pending", "Completed"] },
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          payoutsInr: { $sum: "$netAmount" },
        },
      },
    ]),
    BuyOrder.find()
      .populate("user", "uid username mobileNumber")
      .sort({ createdAt: -1 })
      .limit(8),
    Withdrawal.find()
      .populate("user", "uid username mobileNumber")
      .sort({ createdAt: -1 })
      .limit(8),
  ]);

  const buyDepositMap = new Map(
    dailyBuyTrend.map((d) => [d._id, { depositsInr: d.depositsInr, ordersCount: d.ordersCount }])
  );
  const withdrawMap = new Map(
    dailyWithdrawTrend.map((d) => [d._id, d.payoutsInr])
  );

  const chartTrend = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(startOfToday);
    d.setDate(d.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const key = `${yyyy}-${mm}-${dd}`;
    const label = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    const buyInfo = buyDepositMap.get(key) || { depositsInr: 0, ordersCount: 0 };
    chartTrend.push({
      date: key,
      label,
      depositsInr: Number(buyInfo.depositsInr.toFixed(2)),
      ordersCount: buyInfo.ordersCount,
      payoutsInr: Number((withdrawMap.get(key) || 0).toFixed(2)),
    });
  }

  const balSummary = userBalancesAgg[0] || {
    totalTcoinLiability: 0,
    totalCommissionsPaid: 0,
  };
  const buySummary = buyOrdersAgg[0] || {
    completedOrdersCount: 0,
    totalInrDepositVolume: 0,
    totalInrTypeVolume: 0,
    totalUsdtUnits: 0,
    totalOrderIncomePaid: 0,
  };
  const withdrawSummary = withdrawalsAgg[0] || {
    completedWithdrawalsCount: 0,
    totalPayoutAmount: 0,
  };
  const pendingWithdrawSummary = pendingWithdrawalsAgg[0] || {
    pendingCount: 0,
    pendingAmount: 0,
  };

  return {
    kpis: {
      totalUsers,
      todaySignups,
      vipUsers,
      totalTcoinLiability: Number(balSummary.totalTcoinLiability.toFixed(2)),
      totalCommissionsPaid: Number(balSummary.totalCommissionsPaid.toFixed(2)),
      completedOrdersCount: buySummary.completedOrdersCount,
      totalDepositVolumeInr: Number(buySummary.totalInrDepositVolume.toFixed(2)),
      totalInrOrdersVolume: Number(buySummary.totalInrTypeVolume.toFixed(2)),
      totalUsdtUnitsVolume: Number(buySummary.totalUsdtUnits.toFixed(2)),
      totalOrderIncomePaid: Number(buySummary.totalOrderIncomePaid.toFixed(2)),
      pendingBuyOrdersCount: pendingBuyCount,
      completedWithdrawalsCount: withdrawSummary.completedWithdrawalsCount,
      totalCompletedPayoutsInr: Number(withdrawSummary.totalPayoutAmount.toFixed(2)),
      pendingWithdrawalsCount: pendingWithdrawSummary.pendingCount,
      pendingWithdrawalsAmountInr: Number(
        pendingWithdrawSummary.pendingAmount.toFixed(2)
      ),
    },
    chartTrend,
    recentBuyOrders,
    recentWithdrawals,
  };
};

const listUsers = async ({ search = "", role = "All", page = 1, limit = 20 }) => {
  const query = {};
  if (role && role !== "All") {
    query.role = role;
  }
  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    query.$or = [
      { uid: rx },
      { username: rx },
      { mobileNumber: rx },
      { inviteCode: rx },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(query),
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

const updateUserByAdmin = async (
  targetUserId,
  { role, isVip, isVerified, balanceAdjustment, adjustmentReason },
  actorAdmin
) => {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (
    role &&
    role !== user.role &&
    user._id.toString() === actorAdmin._id.toString()
  ) {
    throw new AppError("You cannot demote your own admin account", 400);
  }

  if (role !== undefined) user.role = role;
  if (isVip !== undefined) user.isVip = isVip;
  if (isVerified !== undefined) user.isVerified = isVerified;

  if (balanceAdjustment !== undefined && Number(balanceAdjustment) !== 0) {
    const delta = Number(Number(balanceAdjustment).toFixed(2));
    const nextBalance = Number((user.tcoinBalance + delta).toFixed(2));
    if (nextBalance < 0) {
      throw new AppError("Adjustment would make user TCoin balance negative", 400);
    }
    user.tcoinBalance = nextBalance;
    if (delta > 0) {
      user.totalEarnings = Number((user.totalEarnings + delta).toFixed(2));
    }

    await user.save();

    await QuotaTransaction.create({
      user: user._id,
      title:
        adjustmentReason && adjustmentReason.trim()
          ? `Admin: ${adjustmentReason.trim()}`
          : delta > 0
          ? "Admin Balance Credit"
          : "Admin Balance Debit",
      category: "admin_adjustment",
      type: delta > 0 ? "credit" : "debit",
      amount: Math.abs(delta),
      currency: "INR",
      balanceAfter: nextBalance,
    });

    return user.toJSON();
  }

  await user.save();
  return user.toJSON();
};

const listAllBuyOrders = async ({
  status = "All",
  type = "All",
  search = "",
  page = 1,
  limit = 20,
}) => {
  const query = {};
  if (status && status !== "All") query.status = status;
  if (type && type !== "All") query.type = type;

  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    const matchingUsers = await User.find({
      $or: [{ uid: rx }, { username: rx }, { mobileNumber: rx }],
    }).select("_id");
    const userIds = matchingUsers.map((u) => u._id);

    query.$or = [
      { orderNumber: rx },
      { utrOrTxHash: rx },
      ...(userIds.length ? [{ user: { $in: userIds } }] : []),
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    BuyOrder.find(query)
      .populate("user", "uid username mobileNumber")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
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

const listAllWithdrawals = async ({
  status = "All",
  search = "",
  page = 1,
  limit = 20,
}) => {
  const query = {};
  if (status && status !== "All") query.status = status;

  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    const matchingUsers = await User.find({
      $or: [{ uid: rx }, { username: rx }, { mobileNumber: rx }],
    }).select("_id");
    const userIds = matchingUsers.map((u) => u._id);

    query.$or = [
      { orderNumber: rx },
      { "bankSnapshot.accountHolder": rx },
      { "bankSnapshot.upiId": rx },
      ...(userIds.length ? [{ user: { $in: userIds } }] : []),
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Withdrawal.find(query)
      .populate("user", "uid username mobileNumber")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Withdrawal.countDocuments(query),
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

const listAllPackages = async () => {
  return OrderPackage.find().sort({ sortOrder: 1, createdAt: 1 });
};

const listAllMessages = async () => {
  return BroadcastMessage.find().sort({ publishedAt: -1, createdAt: -1 });
};

const listAllArticles = async () => {
  return Article.find().sort({ sortOrder: 1, createdAt: 1 });
};

const getPlatformSettings = async () => {
  return PlatformSettings.getSingleton();
};

const updatePlatformSettings = async (payload) => {
  const settings = await PlatformSettings.getSingleton();
  Object.assign(settings, payload);
  await settings.save();
  return settings;
};

module.exports = {
  getDashboardOverview,
  listUsers,
  updateUserByAdmin,
  listAllBuyOrders,
  listAllWithdrawals,
  listAllPackages,
  listAllMessages,
  listAllArticles,
  getPlatformSettings,
  updatePlatformSettings,
};
