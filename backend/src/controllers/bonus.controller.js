const bonusService = require("../services/bonus.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");

const getNewbieStatus = asyncHandler(async (req, res) => {
  const status = await bonusService.getNewbieBonusStatus(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Newbie bonus status fetched",
    data: status,
  });
});

const claimNewbie = asyncHandler(async (req, res) => {
  const result = await bonusService.claimNewbieBonus(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "🎉 ₹60 Newbie Bonus claimed successfully!",
    data: result,
  });
});

const getDailyStatus = asyncHandler(async (req, res) => {
  const status = await bonusService.getDailyBonusStatus(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Daily bonus status fetched",
    data: status,
  });
});

const claimDaily = asyncHandler(async (req, res) => {
  const result = await bonusService.claimDailyBonus(
    req.user._id,
    req.body.currency
  );
  const label =
    result.currency === "INR"
      ? `₹${result.rewardedAmount}`
      : `${result.rewardedAmount} USDT (₹${result.inrCredited})`;

  return sendSuccess(res, {
    statusCode: 200,
    message: `🎉 Daily ${result.currency} Bonus (${label}) claimed!`,
    data: result,
  });
});

module.exports = {
  getNewbieStatus,
  claimNewbie,
  getDailyStatus,
  claimDaily,
};
