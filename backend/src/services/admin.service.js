const User = require("../models/User");
const BuyOrder = require("../models/BuyOrder");
const Withdrawal = require("../models/Withdrawal");
const BankAccount = require("../models/BankAccount");
const OrderPackage = require("../models/OrderPackage");
const BroadcastMessage = require("../models/BroadcastMessage");
const Article = require("../models/Article");
const QuotaTransaction = require("../models/QuotaTransaction");
const CommissionRecord = require("../models/CommissionRecord");
const Otp = require("../models/Otp");
const DailyBonusClaim = require("../models/DailyBonusClaim");
const PlatformSettings = require("../models/PlatformSettings");
const AppError = require("../utils/AppError");
const { invalidateUserAuthCache } = require("../middlewares/auth.middleware");
const { getPeriodRange } = require("../utils/dateRange");
const { generateUid, generateInviteCode } = require("../utils/generators");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const createUniqueUid = async () => {
  for (let i = 0; i < 10; i += 1) {
    const uid = generateUid();
    const exists = await User.exists({ uid });
    if (!exists) return uid;
  }
  return `WX${Date.now().toString().slice(-7)}`;
};

const createUniqueInviteCode = async () => {
  for (let i = 0; i < 10; i += 1) {
    const inviteCode = generateInviteCode();
    const exists = await User.exists({ inviteCode });
    if (!exists) return inviteCode;
  }
  return `wx${Date.now().toString().slice(-6)}`;
};

const getDashboardOverview = async () => {
  const { start: startOfToday } = getPeriodRange("Today");

  const sevenDaysAgo = new Date(startOfToday);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [
    totalUsers,
    totalAdmins,
    blockedUsers,
    todaySignups,
    vipUsers,
    userBalancesAgg,
    buyOrdersAgg,
    todayDepositsAgg,
    pendingBuyCount,
    withdrawalsAgg,
    todayWithdrawalsAgg,
    pendingWithdrawalsAgg,
    dailyBuyTrend,
    dailyWithdrawTrend,
    recentBuyOrders,
    recentWithdrawals,
  ] = await Promise.all([
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "admin" }),
    User.countDocuments({ isBlocked: true }),
    User.countDocuments({ role: "user", createdAt: { $gte: startOfToday } }),
    User.countDocuments({ role: "user", isVip: true }),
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
    BuyOrder.aggregate([
      {
        $match: {
          status: "Completed",
          $or: [
            { completedAt: { $gte: startOfToday } },
            { completedAt: null, createdAt: { $gte: startOfToday } },
          ],
        },
      },
      {
        $group: {
          _id: null,
          todayOrdersCount: { $sum: 1 },
          todayDepositVolume: { $sum: "$inrEquivalent" },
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
      {
        $match: {
          status: "Completed",
          $or: [
            { processedAt: { $gte: startOfToday } },
            { processedAt: null, createdAt: { $gte: startOfToday } },
          ],
        },
      },
      {
        $group: {
          _id: null,
          todayWithdrawalsCount: { $sum: 1 },
          todayPayoutAmount: { $sum: "$netAmount" },
        },
      },
    ]),
    Withdrawal.aggregate([
      { $match: { status: { $in: ["Pending", "Processing"] } } },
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
          status: { $in: ["Pending", "Processing", "Completed"] },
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
      .limit(25),
    Withdrawal.find()
      .populate("user", "uid username mobileNumber")
      .populate("bankAccount", "accountNumber")
      .sort({ createdAt: -1 })
      .limit(25),
  ]);

  const buyDepositMap = new Map(
    dailyBuyTrend.map((d) => [
      d._id,
      { depositsInr: d.depositsInr, ordersCount: d.ordersCount },
    ])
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
    const label = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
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
  const todayDepositSummary = todayDepositsAgg[0] || {
    todayOrdersCount: 0,
    todayDepositVolume: 0,
  };
  const todayWithdrawSummary = todayWithdrawalsAgg[0] || {
    todayWithdrawalsCount: 0,
    todayPayoutAmount: 0,
  };
  const pendingWithdrawSummary = pendingWithdrawalsAgg[0] || {
    pendingCount: 0,
    pendingAmount: 0,
  };

  return {
    kpis: {
      totalUsers,
      totalAdmins,
      blockedUsers,
      todaySignups,
      vipUsers,
      totalTcoinLiability: Number(balSummary.totalTcoinLiability.toFixed(2)),
      totalCommissionsPaid: Number(balSummary.totalCommissionsPaid.toFixed(2)),
      completedOrdersCount: buySummary.completedOrdersCount,
      totalDepositVolumeInr: Number(buySummary.totalInrDepositVolume.toFixed(2)),
      todayDepositOrdersCount: todayDepositSummary.todayOrdersCount,
      todayDepositVolumeInr: Number(
        todayDepositSummary.todayDepositVolume.toFixed(2)
      ),
      totalInrOrdersVolume: Number(buySummary.totalInrTypeVolume.toFixed(2)),
      totalUsdtUnitsVolume: Number(buySummary.totalUsdtUnits.toFixed(2)),
      totalOrderIncomePaid: Number(buySummary.totalOrderIncomePaid.toFixed(2)),
      pendingBuyOrdersCount: pendingBuyCount,
      completedWithdrawalsCount: withdrawSummary.completedWithdrawalsCount,
      totalCompletedPayoutsInr: Number(
        withdrawSummary.totalPayoutAmount.toFixed(2)
      ),
      todayWithdrawalsCount: todayWithdrawSummary.todayWithdrawalsCount,
      todayWithdrawalsAmountInr: Number(
        todayWithdrawSummary.todayPayoutAmount.toFixed(2)
      ),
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

const listUsers = async ({
  search = "",
  role = "user",
  status = "All",
  page = 1,
  limit = 20,
}) => {
  const query = {};
  if (role && role !== "All") {
    query.role = role;
  }
  if (status === "Active") {
    query.isBlocked = { $ne: true };
  } else if (status === "Blocked") {
    query.isBlocked = true;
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

const createUserByAdmin = async ({
  mobileNumber,
  password,
  username,
  role = "user",
  isVip = true,
}) => {
  const existingMobile = await User.exists({ mobileNumber });
  if (existingMobile) {
    throw new AppError("Mobile number is already registered", 409);
  }

  const uid = await createUniqueUid();
  const finalUsername = username && username.trim() ? username.trim() : uid;

  const existingUsername = await User.exists({
    username: { $regex: new RegExp(`^${escapeRegex(finalUsername)}$`, "i") },
  });
  if (existingUsername) {
    throw new AppError("Username is already taken", 409);
  }

  const inviteCode = await createUniqueInviteCode();
  const created = await User.create({
    uid,
    username: finalUsername,
    mobileNumber,
    password,
    role,
    isVip,
    isVerified: true,
    isBlocked: false,
    inviteCode,
  });

  await QuotaTransaction.create({
    user: created._id,
    title: "Registration Bonus Init",
    category: "registration",
    type: "credit",
    amount: 0,
    currency: "INR",
    balanceAfter: 0,
  });

  return created.toJSON();
};

const getUserFullDetail = async (userId) => {
  const user = await User.findById(userId).populate(
    "referredBy",
    "uid username mobileNumber inviteCode"
  );
  if (!user) {
    throw new AppError("User account not found", 404);
  }

  const [
    bankAccounts,
    buyOrders,
    withdrawals,
    quotaHistory,
    level1Count,
    level2Count,
    level3Count,
    tierCommAgg,
    teamMembersDocs,
  ] = await Promise.all([
    BankAccount.find({ user: user._id, isActive: true }).sort({
      isPrimary: -1,
      createdAt: -1,
    }),
    BuyOrder.find({ user: user._id }).sort({ createdAt: -1 }).limit(500),
    Withdrawal.find({ user: user._id })
      .populate("bankAccount", "accountNumber")
      .sort({ createdAt: -1 })
      .limit(500),
    QuotaTransaction.find({ user: user._id }).sort({ createdAt: -1 }).limit(250),
    User.countDocuments({ referredBy: user._id }),
    User.countDocuments({ referrerLevel2: user._id }),
    User.countDocuments({ referrerLevel3: user._id }),
    CommissionRecord.aggregate([
      { $match: { beneficiary: user._id } },
      { $group: { _id: "$level", total: { $sum: "$commissionAmount" } } },
    ]),
    User.find({
      $or: [
        { referredBy: user._id },
        { referrerLevel2: user._id },
        { referrerLevel3: user._id },
      ],
    })
      .select(
        "uid username mobileNumber isBlocked tcoinBalance createdAt referredBy referrerLevel2"
      )
      .sort({ createdAt: -1 })
      .limit(500),
  ]);

  const tierMap = { 1: 0, 2: 0, 3: 0 };
  for (const row of tierCommAgg) {
    tierMap[row._id] = Number(row.total.toFixed(2));
  }

  const memberIds = teamMembersDocs.map((m) => m._id);
  const memberCommAgg = memberIds.length
    ? await CommissionRecord.aggregate([
        {
          $match: {
            beneficiary: user._id,
            sourceUser: { $in: memberIds },
          },
        },
        {
          $group: {
            _id: "$sourceUser",
            contributed: { $sum: "$commissionAmount" },
          },
        },
      ])
    : [];

  const contribMap = new Map(
    memberCommAgg.map((row) => [
      row._id.toString(),
      Number(row.contributed.toFixed(2)),
    ])
  );

  const sponsoredMembers = teamMembersDocs.map((member) => {
    let level = 3;
    if (
      member.referredBy &&
      member.referredBy.toString() === user._id.toString()
    ) {
      level = 1;
    } else if (
      member.referrerLevel2 &&
      member.referrerLevel2.toString() === user._id.toString()
    ) {
      level = 2;
    }

    return {
      _id: member._id,
      uid: member.uid,
      username: member.username,
      mobileNumber: member.mobileNumber,
      isBlocked: Boolean(member.isBlocked),
      tcoinBalance: Number((member.tcoinBalance || 0).toFixed(2)),
      level,
      joinedAt: member.createdAt,
      commissionContributed: contribMap.get(member._id.toString()) || 0,
    };
  });

  return {
    user: user.toJSON(),
    bankAccounts,
    buyOrders,
    withdrawals,
    quotaHistory,
    team: {
      totalMembers: level1Count + level2Count + level3Count,
      totalCommission: Number(
        (tierMap[1] + tierMap[2] + tierMap[3]).toFixed(2)
      ),
      tiers: {
        level1: { count: level1Count, commission: tierMap[1] },
        level2: { count: level2Count, commission: tierMap[2] },
        level3: { count: level3Count, commission: tierMap[3] },
      },
      sponsoredMembers,
    },
  };
};

const updateUserByAdmin = async (
  targetUserId,
  {
    username,
    mobileNumber,
    newPassword,
    role,
    isVip,
    isVerified,
    isBlocked,
    needWithdrawAmount,
    balanceAdjustment,
    adjustmentReason,
  },
  actorAdmin
) => {
  const user = await User.findById(targetUserId).select(
    "+password +refreshTokenHash"
  );
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const isSelf = user._id.toString() === actorAdmin._id.toString();

  if (isSelf && role && role !== user.role) {
    throw new AppError("You cannot demote your own admin account", 400);
  }

  if (isSelf && isBlocked === true) {
    throw new AppError("You cannot block your own admin account", 400);
  }

  if (username && username.trim() && username.trim() !== user.username) {
    const cleanUsername = username.trim();
    const duplicateUser = await User.exists({
      _id: { $ne: user._id },
      username: { $regex: new RegExp(`^${escapeRegex(cleanUsername)}$`, "i") },
    });
    if (duplicateUser) {
      throw new AppError("Username is already taken by another account", 409);
    }
    user.username = cleanUsername;
  }

  if (mobileNumber && mobileNumber !== user.mobileNumber) {
    const duplicateMobile = await User.exists({
      _id: { $ne: user._id },
      mobileNumber,
    });
    if (duplicateMobile) {
      throw new AppError(
        "Mobile number is already registered to another account",
        409
      );
    }
    user.mobileNumber = mobileNumber;
  }

  if (newPassword) {
    user.password = newPassword;
    user.refreshTokenHash = null;
  }

  if (role !== undefined) user.role = role;
  if (isVip !== undefined) user.isVip = isVip;
  if (isVerified !== undefined) user.isVerified = isVerified;
  if (needWithdrawAmount !== undefined) {
    user.needWithdrawAmount = Math.max(0, Number(needWithdrawAmount) || 0);
  }
  if (isBlocked !== undefined) {
    user.isBlocked = isBlocked;
    if (isBlocked) {
      user.refreshTokenHash = null;
    }
  }

  if (balanceAdjustment !== undefined && Number(balanceAdjustment) !== 0) {
    const delta = Number(Number(balanceAdjustment).toFixed(2));
    const nextBalance = Number((user.tcoinBalance + delta).toFixed(2));
    if (nextBalance < 0) {
      throw new AppError(
        "Adjustment would make user TCoin balance negative",
        400
      );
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

    invalidateUserAuthCache(user._id);
    return user.toJSON();
  }

  await user.save();
  invalidateUserAuthCache(user._id);
  return user.toJSON();
};

const deleteUserByAdmin = async (targetUserId, actorAdmin) => {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw new AppError("User account not found", 404);
  }

  if (user._id.toString() === actorAdmin._id.toString()) {
    throw new AppError("You cannot delete your own admin account", 400);
  }

  await Promise.all([
    User.updateMany({ referredBy: user._id }, { $set: { referredBy: null } }),
    User.updateMany(
      { referrerLevel2: user._id },
      { $set: { referrerLevel2: null } }
    ),
    User.updateMany(
      { referrerLevel3: user._id },
      { $set: { referrerLevel3: null } }
    ),
    BankAccount.deleteMany({ user: user._id }),
    Otp.deleteMany({ mobileNumber: user.mobileNumber }),
    DailyBonusClaim.deleteMany({ user: user._id }),
    User.deleteOne({ _id: user._id }),
  ]);

  invalidateUserAuthCache(user._id);
  return { deletedId: targetUserId, uid: user.uid };
};

const adminCreateUserBank = async (userId, payload) => {
  const userExists = await User.exists({ _id: userId });
  if (!userExists) {
    throw new AppError("User not found", 404);
  }

  const existingCount = await BankAccount.countDocuments({
    user: userId,
    isActive: true,
  });
  const shouldBePrimary = existingCount === 0 || Boolean(payload.isPrimary);

  if (shouldBePrimary && existingCount > 0) {
    await BankAccount.updateMany(
      { user: userId, isActive: true },
      { $set: { isPrimary: false } }
    );
  }

  return BankAccount.create({
    user: userId,
    bankName: payload.bankName,
    accountHolder: payload.accountHolder,
    accountNumber: payload.accountNumber,
    ifscCode: payload.ifscCode.toUpperCase(),
    upiId: payload.upiId.toLowerCase(),
    isPrimary: shouldBePrimary,
    isActive: true,
  });
};

const adminUpdateUserBank = async (userId, bankId, payload) => {
  const bank = await BankAccount.findOne({
    _id: bankId,
    user: userId,
    isActive: true,
  });
  if (!bank) {
    throw new AppError("Bank account not found for this user", 404);
  }

  if (payload.isPrimary) {
    await BankAccount.updateMany(
      { user: userId, _id: { $ne: bankId }, isActive: true },
      { $set: { isPrimary: false } }
    );
    bank.isPrimary = true;
  }

  bank.bankName = payload.bankName;
  bank.accountHolder = payload.accountHolder;
  bank.accountNumber = payload.accountNumber;
  bank.ifscCode = payload.ifscCode.toUpperCase();
  bank.upiId = payload.upiId.toLowerCase();

  await bank.save();
  return bank;
};

const adminDeleteUserBank = async (userId, bankId) => {
  const deleted = await BankAccount.findOneAndDelete({
    _id: bankId,
    user: userId,
  });
  if (!deleted) {
    throw new AppError("Bank account not found", 404);
  }

  if (deleted.isPrimary) {
    const next = await BankAccount.findOne({
      user: userId,
      isActive: true,
    }).sort({ createdAt: -1 });
    if (next) {
      next.isPrimary = true;
      await next.save();
    }
  }

  return deleted;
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
  frequency = "All",
  search = "",
  page = 1,
  limit = 20,
}) => {
  const query = {};
  if (status && status !== "All") query.status = status;

  if (frequency && frequency !== "All") {
    const groupedByUser = await Withdrawal.aggregate([
      { $sort: { createdAt: 1, _id: 1 } },
      {
        $group: {
          _id: "$user",
          ids: { $push: "$_id" },
        },
      },
    ]);

    const matchedIds = [];
    for (const group of groupedByUser) {
      if (frequency === "1" && group.ids[0]) {
        matchedIds.push(group.ids[0]);
      } else if (frequency === "2" && group.ids[1]) {
        matchedIds.push(group.ids[1]);
      } else if (frequency === "3" && group.ids[2]) {
        matchedIds.push(group.ids[2]);
      } else if (frequency === "4+" && group.ids.length >= 4) {
        matchedIds.push(...group.ids.slice(3));
      }
    }

    query._id = { $in: matchedIds };
  }

  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    const matchingUsers = await User.find({
      $or: [{ uid: rx }, { username: rx }, { mobileNumber: rx }],
    }).select("_id");
    const userIds = matchingUsers.map((u) => u._id);

    query.$or = [
      { orderNumber: rx },
      { "bankSnapshot.accountHolder": rx },
      { "bankSnapshot.accountNumber": rx },
      { "bankSnapshot.upiId": rx },
      ...(userIds.length ? [{ user: { $in: userIds } }] : []),
    ];
  }

  const skip = (page - 1) * limit;
  const [docs, total] = await Promise.all([
    Withdrawal.find(query)
      .populate("user", "uid username mobileNumber")
      .populate("bankAccount", "accountNumber")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Withdrawal.countDocuments(query),
  ]);

  const pageUserIds = [
    ...new Set(
      docs
        .map((d) => (d.user && d.user._id ? d.user._id.toString() : null))
        .filter(Boolean)
    ),
  ];

  const seqMap = new Map();
  const userTotalMap = new Map();

  if (pageUserIds.length > 0) {
    const allUserWithdrawals = await Withdrawal.find({
      user: { $in: pageUserIds },
    })
      .select("_id user")
      .sort({ createdAt: 1, _id: 1 })
      .lean();

    const perUserCounter = new Map();
    for (const row of allUserWithdrawals) {
      const uidKey = row.user.toString();
      const nextCount = (perUserCounter.get(uidKey) || 0) + 1;
      perUserCounter.set(uidKey, nextCount);
      seqMap.set(row._id.toString(), nextCount);
    }
    for (const [uidKey, totalCount] of perUserCounter.entries()) {
      userTotalMap.set(uidKey, totalCount);
    }
  }

  const items = docs.map((doc) => {
    const obj = doc.toObject();
    const uidKey =
      obj.user && obj.user._id ? obj.user._id.toString() : null;
    const seq = seqMap.get(obj._id.toString()) || 1;
    obj.withdrawalNumber = seq;
    obj.withdrawalAttempt = seq;
    obj.userTotalWithdrawals = uidKey ? userTotalMap.get(uidKey) || 1 : 1;
    return obj;
  });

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

const listAllPackages = async ({ page = 1, limit = 12 } = {}) => {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    OrderPackage.find()
      .sort({ sortOrder: 1, createdAt: 1 })
      .skip(skip)
      .limit(limit),
    OrderPackage.countDocuments(),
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

const listAllMessages = async ({ search = "", page = 1, limit = 10 } = {}) => {
  const query = {};
  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    query.$or = [{ title: rx }, { tag: rx }, { content: rx }];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    BroadcastMessage.find(query)
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    BroadcastMessage.countDocuments(query),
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

const listAllArticles = async ({ search = "", page = 1, limit = 10 } = {}) => {
  const query = {};
  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    query.$or = [
      { title: rx },
      { badge: rx },
      { slug: rx },
      { description: rx },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Article.find(query)
      .sort({ sortOrder: 1, createdAt: 1 })
      .skip(skip)
      .limit(limit),
    Article.countDocuments(query),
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
  createUserByAdmin,
  getUserFullDetail,
  updateUserByAdmin,
  deleteUserByAdmin,
  adminCreateUserBank,
  adminUpdateUserBank,
  adminDeleteUserBank,
  listAllBuyOrders,
  listAllWithdrawals,
  listAllPackages,
  listAllMessages,
  listAllArticles,
  getPlatformSettings,
  updatePlatformSettings,
};
