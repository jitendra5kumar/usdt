const withdrawalService = require("../services/withdrawal.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");

const submitWithdrawal = asyncHandler(async (req, res) => {
  const result = await withdrawalService.createWithdrawal(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Withdrawal request submitted to P2P Match Queue!",
    data: result,
  });
});

const getMyWithdrawals = asyncHandler(async (req, res) => {
  const { items, pagination } = await withdrawalService.listWithdrawals(
    req.user._id,
    req.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: "Sell history fetched",
    data: items,
    meta: pagination,
  });
});

const adminUpdateWithdrawal = asyncHandler(async (req, res) => {
  const updated = await withdrawalService.adminUpdateWithdrawalStatus(
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: `Withdrawal ${updated.status.toLowerCase()}`,
    data: updated,
  });
});

module.exports = {
  submitWithdrawal,
  getMyWithdrawals,
  adminUpdateWithdrawal,
};
