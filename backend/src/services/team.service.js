const User = require("../models/User");
const CommissionRecord = require("../models/CommissionRecord");
const AppError = require("../utils/AppError");
const { getPeriodRange } = require("../utils/dateRange");

const getTeamDashboard = async (userId, { page = 1, limit = 20 } = {}) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const todayRange = getPeriodRange("Today");
  const yesterdayRange = getPeriodRange("Yesterday");

  const [
    level1Count,
    level2Count,
    level3Count,
    tierCommAgg,
    todayCommAgg,
    yesterdayCommAgg,
    directMembers,
  ] = await Promise.all([
    User.countDocuments({ referredBy: user._id }),
    User.countDocuments({ referrerLevel2: user._id }),
    User.countDocuments({ referrerLevel3: user._id }),
    CommissionRecord.aggregate([
      { $match: { beneficiary: user._id } },
      {
        $group: {
          _id: "$level",
          total: { $sum: "$commissionAmount" },
        },
      },
    ]),
    CommissionRecord.aggregate([
      {
        $match: {
          beneficiary: user._id,
          createdAt: { $gte: todayRange.start, $lt: todayRange.end },
        },
      },
      { $group: { _id: null, total: { $sum: "$commissionAmount" } } },
    ]),
    CommissionRecord.aggregate([
      {
        $match: {
          beneficiary: user._id,
          createdAt: { $gte: yesterdayRange.start, $lt: yesterdayRange.end },
        },
      },
      { $group: { _id: null, total: { $sum: "$commissionAmount" } } },
    ]),
    User.find({
      $or: [
        { referredBy: user._id },
        { referrerLevel2: user._id },
        { referrerLevel3: user._id },
      ],
    })
      .select("uid username createdAt referredBy referrerLevel2")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  const tierMap = { 1: 0, 2: 0, 3: 0 };
  for (const row of tierCommAgg) {
    tierMap[row._id] = Number(row.total.toFixed(2));
  }

  const totalCommission = Number(
    (tierMap[1] + tierMap[2] + tierMap[3]).toFixed(2)
  );
  const totalMembers = level1Count + level2Count + level3Count;

  // Compute commission contributed per member in current page
  const memberIds = directMembers.map((m) => m._id);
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
    memberCommAgg.map((item) => [
      item._id.toString(),
      Number(item.contributed.toFixed(2)),
    ])
  );

  const sponsoredMembers = directMembers.map((member) => {
    let level = 3;
    if (member.referredBy && member.referredBy.toString() === user._id.toString()) {
      level = 1;
    } else if (
      member.referrerLevel2 &&
      member.referrerLevel2.toString() === user._id.toString()
    ) {
      level = 2;
    }

    return {
      id: member._id,
      uid: member.uid,
      username: member.username,
      level,
      joinedAt: member.createdAt,
      commissionContributed: contribMap.get(member._id.toString()) || 0,
    };
  });

  return {
    uid: user.uid,
    inviteCode: user.inviteCode,
    totalMembers,
    totalCommission,
    todayCommission: Number((todayCommAgg[0]?.total || 0).toFixed(2)),
    yesterdayCommission: Number((yesterdayCommAgg[0]?.total || 0).toFixed(2)),
    tiers: {
      level1: { count: level1Count, commission: tierMap[1], rebatePercent: 10 },
      level2: { count: level2Count, commission: tierMap[2], rebatePercent: 5 },
      level3: { count: level3Count, commission: tierMap[3], rebatePercent: 2 },
    },
    sponsoredMembers,
    pagination: {
      page,
      limit,
      total: totalMembers,
      totalPages: Math.ceil(totalMembers / limit) || 1,
    },
  };
};

module.exports = {
  getTeamDashboard,
};
