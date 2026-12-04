const walletService = require("../services/wallet.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");

const getSummary = asyncHandler(async (req, res) => {
  const summary = await walletService.getWalletSummary(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Wallet summary fetched",
    data: summary,
  });
});

const getStatistics = asyncHandler(async (req, res) => {
  const stats = await walletService.getWalletStatistics(
    req.user._id,
    req.query.period
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: "Wallet statistics fetched",
    data: stats,
  });
});

const getQuotaHistory = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || "20", 10)));
  const { items, pagination } = await walletService.getQuotaHistory(req.user._id, {
    page,
    limit,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: "Quota history fetched",
    data: items,
    meta: pagination,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const updatedUser = await walletService.updateProfile(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Username updated to ${updatedUser.username}!`,
    data: updatedUser,
  });
});

module.exports = {
  getSummary,
  getStatistics,
  getQuotaHistory,
  updateProfile,
};
