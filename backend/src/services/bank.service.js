const BankAccount = require("../models/BankAccount");
const AppError = require("../utils/AppError");

const listBankAccounts = async (userId) => {
  return BankAccount.find({ user: userId, isActive: true }).sort({
    isPrimary: -1,
    createdAt: -1,
  });
};

const createBankAccount = async (userId, payload) => {
  const existingCount = await BankAccount.countDocuments({
    user: userId,
    isActive: true,
  });

  const duplicate = await BankAccount.findOne({
    user: userId,
    accountNumber: payload.accountNumber,
    isActive: true,
  });

  if (duplicate) {
    throw new AppError("This bank account number is already linked", 409);
  }

  const shouldBePrimary = existingCount === 0 || Boolean(payload.isPrimary);

  if (shouldBePrimary && existingCount > 0) {
    await BankAccount.updateMany(
      { user: userId, isActive: true },
      { $set: { isPrimary: false } }
    );
  }

  const bankAccount = await BankAccount.create({
    user: userId,
    bankName: payload.bankName,
    accountHolder: payload.accountHolder,
    accountNumber: payload.accountNumber,
    ifscCode: payload.ifscCode.toUpperCase(),
    upiId: payload.upiId.toLowerCase(),
    isPrimary: shouldBePrimary,
    isActive: true,
  });

  return bankAccount;
};

const setPrimaryBankAccount = async (userId, bankId) => {
  const target = await BankAccount.findOne({
    _id: bankId,
    user: userId,
    isActive: true,
  });
  if (!target) {
    throw new AppError("Bank account not found", 404);
  }

  await BankAccount.updateMany(
    { user: userId, isActive: true },
    { $set: { isPrimary: false } }
  );

  target.isPrimary = true;
  await target.save();
  return target;
};

const deleteBankAccount = async (userId, bankId) => {
  const account = await BankAccount.findOneAndDelete({
    _id: bankId,
    user: userId,
  });

  if (!account) {
    throw new AppError("Bank account not found", 404);
  }

  if (account.isPrimary) {
    const nextAccount = await BankAccount.findOne({
      user: userId,
      isActive: true,
    }).sort({ createdAt: -1 });
    if (nextAccount) {
      nextAccount.isPrimary = true;
      await nextAccount.save();
    }
  }

  return account;
};

module.exports = {
  listBankAccounts,
  createBankAccount,
  setPrimaryBankAccount,
  deleteBankAccount,
};
