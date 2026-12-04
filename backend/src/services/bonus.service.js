const User = require("../models/User");
const BuyOrder = require("../models/BuyOrder");
const QuotaTransaction = require("../models/QuotaTransaction");
const DailyBonusClaim = require("../models/DailyBonusClaim");
const env = require("../config/env");
const AppError = require("../utils/AppError");
const { getDailyBonusCycleBounds } = require("../utils/dateRange");

const NEWBIE_REWARD_INR = 60;

const INR_DAILY_TIERS = [
  { target: 8, reward: 7 },
  { target: 12, reward: 17 },
  { target: 18, reward: 27 },
];

const USDT_DAILY_TIERS = [
  { target: 300, reward: 1 },
  { target: 500, reward: 2 },
  { target: 800, reward: 3 },
];

const getNewbieBonusStatus = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const rechargeAgg = await BuyOrder.aggregate([
    { $match: { user: user._id, status: "Completed" } },
    { $group: { _id: null, totalInr: { $sum: "$inrEquivalent" } } },
  ]);

  const eventRecharge = Number((rechargeAgg[0]?.totalInr || 0).toFixed(2));

  // Calculate remaining seconds in 24h newbie window (with active rolling window fallback)
  const elapsedMs = Date.now() - new Date(user.createdAt).getTime();
  const windowMs = 24 * 3600 * 1000;
  const remainingMs =
    elapsedMs < windowMs
      ? windowMs - elapsedMs
      : windowMs - (elapsedMs % windowMs);

  const tasks = user.starterTasks || {
    setPin: true,
    addSupport: true,
    joinBot: true,
  };
  const completedTasksCount = [tasks.setPin, tasks.addSupport, tasks.joinBot].filter(
    Boolean
  ).length;

  return {
    secondsLeft: Math.max(0, Math.floor(remainingMs / 1000)),
    eventRecharge,
    claimableReward: user.newbieBonusClaimed ? 0 : NEWBIE_REWARD_INR,
    bonusAmount: NEWBIE_REWARD_INR,
    hasClaimed: Boolean(user.newbieBonusClaimed),
    completedTasksCount,
    totalTasksCount: 3,
    starterTasks: tasks,
  };
};

const claimNewbieBonus = async (userId) => {
  const updatedUser = await User.findOneAndUpdate(
    { _id: userId, newbieBonusClaimed: false },
    {
      $set: { newbieBonusClaimed: true },
      $inc: {
        tcoinBalance: NEWBIE_REWARD_INR,
        totalEarnings: NEWBIE_REWARD_INR,
      },
    },
    { new: true }
  );

  if (!updatedUser) {
    const existing = await User.findById(userId);
    if (!existing) throw new AppError("User not found", 404);
    throw new AppError("Newbie bonus has already been claimed!", 400);
  }

  await QuotaTransaction.create({
    user: updatedUser._id,
    title: "Newbie Bonus Claimed",
    category: "newbie_bonus",
    type: "credit",
    amount: NEWBIE_REWARD_INR,
    currency: "INR",
    balanceAfter: Number(updatedUser.tcoinBalance.toFixed(2)),
  });

  return {
    rewardedAmount: NEWBIE_REWARD_INR,
    tcoinBalance: Number(updatedUser.tcoinBalance.toFixed(2)),
    hasClaimed: true,
  };
};

const getDailyBonusStatus = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const { cycleDate, startUtc, endUtc } = getDailyBonusCycleBounds();

  const [inrOrdersCount, usdtAgg, claims] = await Promise.all([
    BuyOrder.countDocuments({
      user: user._id,
      type: "INR",
      status: "Completed",
      completedAt: { $gte: startUtc, $lt: endUtc },
    }),
    BuyOrder.aggregate([
      {
        $match: {
          user: user._id,
          type: "USDT",
          status: "Completed",
          completedAt: { $gte: startUtc, $lt: endUtc },
        },
      },
      { $group: { _id: null, totalUsdt: { $sum: "$amount" } } },
    ]),
    DailyBonusClaim.find({ user: user._id, cycleDate }),
  ]);

  const dailyUsdtRecharge = Number((usdtAgg[0]?.totalUsdt || 0).toFixed(2));
  const claimedInrTargets = new Set(
    claims.filter((c) => c.currency === "INR").map((c) => c.tierTarget)
  );
  const claimedUsdtTargets = new Set(
    claims.filter((c) => c.currency === "USDT").map((c) => c.tierTarget)
  );

  const inrTiers = INR_DAILY_TIERS.map((tier) => {
    const unlocked = inrOrdersCount >= tier.target;
    const claimed = claimedInrTargets.has(tier.target);
    return {
      target: tier.target,
      current: Math.min(inrOrdersCount, tier.target),
      reward: tier.reward,
      unlocked,
      claimed,
      progressPercent: Math.min(100, Math.round((inrOrdersCount / tier.target) * 100)),
    };
  });

  const usdtTiers = USDT_DAILY_TIERS.map((tier) => {
    const unlocked = dailyUsdtRecharge >= tier.target;
    const claimed = claimedUsdtTargets.has(tier.target);
    return {
      target: tier.target,
      current: Math.min(dailyUsdtRecharge, tier.target),
      reward: tier.reward,
      unlocked,
      claimed,
      progressPercent: Math.min(100, Math.round((dailyUsdtRecharge / tier.target) * 100)),
    };
  });

  const claimableInrReward = inrTiers
    .filter((t) => t.unlocked && !t.claimed)
    .reduce((sum, t) => sum + t.reward, 0);

  const claimableUsdtReward = usdtTiers
    .filter((t) => t.unlocked && !t.claimed)
    .reduce((sum, t) => sum + t.reward, 0);

  return {
    cycleDate,
    resetTimeIst: "03:20",
    inr: {
      depositOrders: inrOrdersCount,
      expectedReward: claimableInrReward,
      tiers: inrTiers,
    },
    usdt: {
      dailyRecharge: dailyUsdtRecharge,
      expectedReward: claimableUsdtReward,
      tiers: usdtTiers,
    },
  };
};

const claimDailyBonus = async (userId, currency) => {
  const status = await getDailyBonusStatus(userId);
  const { cycleDate } = status;

  if (currency === "INR") {
    const eligibleTiers = status.inr.tiers.filter((t) => t.unlocked && !t.claimed);
    if (eligibleTiers.length === 0) {
      throw new AppError(
        "No claimable INR daily rewards right now. Complete orders to unlock!",
        400
      );
    }

    let totalRewardInr = 0;
    for (const tier of eligibleTiers) {
      await DailyBonusClaim.create({
        user: userId,
        cycleDate,
        currency: "INR",
        tierTarget: tier.target,
        rewardAmount: tier.reward,
      });
      totalRewardInr += tier.reward;
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $inc: { tcoinBalance: totalRewardInr, totalEarnings: totalRewardInr } },
      { new: true }
    );

    await QuotaTransaction.create({
      user: userId,
      title: `INR Daily Bonus (${cycleDate})`,
      category: "daily_bonus",
      type: "credit",
      amount: totalRewardInr,
      currency: "INR",
      balanceAfter: Number(updatedUser.tcoinBalance.toFixed(2)),
    });

    return {
      currency: "INR",
      rewardedAmount: totalRewardInr,
      tcoinBalance: Number(updatedUser.tcoinBalance.toFixed(2)),
    };
  }

  const eligibleTiers = status.usdt.tiers.filter((t) => t.unlocked && !t.claimed);
  if (eligibleTiers.length === 0) {
    throw new AppError(
      "No claimable USDT daily rewards right now. Recharge to unlock!",
      400
    );
  }

  let totalRewardUsdt = 0;
  for (const tier of eligibleTiers) {
    await DailyBonusClaim.create({
      user: userId,
      cycleDate,
      currency: "USDT",
      tierTarget: tier.target,
      rewardAmount: tier.reward,
    });
    totalRewardUsdt += tier.reward;
  }

  const inrEquivalent = Number((totalRewardUsdt * env.USDT_BASE_RATE_INR).toFixed(2));
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    {
      $inc: {
        usdtBalance: totalRewardUsdt,
        tcoinBalance: inrEquivalent,
        totalEarnings: inrEquivalent,
      },
    },
    { new: true }
  );

  await QuotaTransaction.create({
    user: userId,
    title: `USDT Daily Bonus (+${totalRewardUsdt} USDT)`,
    category: "daily_bonus",
    type: "credit",
    amount: inrEquivalent,
    currency: "INR",
    balanceAfter: Number(updatedUser.tcoinBalance.toFixed(2)),
  });

  return {
    currency: "USDT",
    rewardedAmount: totalRewardUsdt,
    inrCredited: inrEquivalent,
    tcoinBalance: Number(updatedUser.tcoinBalance.toFixed(2)),
  };
};

module.exports = {
  getNewbieBonusStatus,
  claimNewbieBonus,
  getDailyBonusStatus,
  claimDailyBonus,
};
