const bankService = require("../services/bank.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");

const getMyBankAccounts = asyncHandler(async (req, res) => {
  const accounts = await bankService.listBankAccounts(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Bank accounts fetched",
    data: accounts,
  });
});

const addBankAccount = asyncHandler(async (req, res) => {
  const account = await bankService.createBankAccount(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Bank account added successfully!",
    data: account,
  });
});

const setPrimaryBankAccount = asyncHandler(async (req, res) => {
  const account = await bankService.setPrimaryBankAccount(
    req.user._id,
    req.params.id
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: "Primary bank account updated",
    data: account,
  });
});

const deleteBankAccount = asyncHandler(async (req, res) => {
  await bankService.deleteBankAccount(req.user._id, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Bank account removed",
  });
});

module.exports = {
  getMyBankAccounts,
  addBankAccount,
  setPrimaryBankAccount,
  deleteBankAccount,
};
