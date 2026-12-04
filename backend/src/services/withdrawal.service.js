const Withdrawal = require("../models/Withdrawal");
const BankAccount = require("../models/BankAccount");
const User = require("../models/User");
const QuotaTransaction = require("../models/QuotaTransaction");
const AppError = require("../utils/AppError");
const { generateOrderNumber } = require("../utils/generators");

const createUniqueSellNumber = async () => {
  for (let i = 0; i < 8; i += 1) {
    const orderNumber = generateOrderNumber("SELL");
    const exists = await Withdrawal.exists({ orderNumber });
    if (!exists) return orderNumber;
  }
  return `SELL-${Date.now()}`;
};

const createWithdrawal = async (userId, { amount, bankAccountId }) => {
  const numericAmount = Number(Number(amount).toFixed(2));
  if (!numericAmount || numericAmount <= 0) {
    throw new AppError("Please enter a valid withdrawal amount", 400);
  }

  let bankAccount;
  if (bankAccountId) {
    bankAccount = await BankAccount.findOne({
      _id: bankAccountId,
      user: userId,
      isActive: true,
    });
  } else {
    bankAccount = await BankAccount.findOne({
      user: userId,
      isActive: true,
    }).sort({ isPrimary: -1, createdAt: -1 });
  }

  if (!bankAccount) {
    throw new AppError("Please register an active bank account first", 400);
  }

  // Atomic balance check & deduction
  const updatedUser = await User.findOneAndUpdate(
    { _id: userId, tcoinBalance: { $gte: numericAmount } },
    { $inc: { tcoinBalance: -numericAmount } },
    { new: true }
  );

  if (!updatedUser) {
    throw new AppError("Insufficient balance for withdrawal", 400);
  }

  const orderNumber = await createUniqueSellNumber();
  const withdrawal = await Withdrawal.create({
    user: userId,
    orderNumber,
    bankAccount: bankAccount._id,
    bankSnapshot: {
      bankName: bankAccount.bankName,
      accountHolder: bankAccount.accountHolder,
      accountNumberLast4: bankAccount.accountNumber.slice(-4),
      ifscCode: bankAccount.ifscCode,
      upiId: bankAccount.upiId,
    },
    amount: numericAmount,
    fee: 0,
    netAmount: numericAmount,
    status: "Pending",
  });

  await QuotaTransaction.create({
    user: userId,
    title: `Sell / Withdrawal (${orderNumber})`,
    category: "withdrawal",
    type: "debit",
    amount: numericAmount,
    currency: "INR",
    balanceAfter: Number(updatedUser.tcoinBalance.toFixed(2)),
    referenceId: withdrawal._id,
  });

  return {
    withdrawal,
    availableBalance: Number(updatedUser.tcoinBalance.toFixed(2)),
  };
};

const listWithdrawals = async (userId, { status = "All", page = 1, limit = 20 }) => {
  const query = { user: userId };
  if (status && status !== "All") {
    query.status = status;
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Withdrawal.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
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

const adminUpdateWithdrawalStatus = async (withdrawalId, { status, remarks = "" }) => {
  const withdrawal = await Withdrawal.findOne({
    _id: withdrawalId,
    status: "Pending",
  });

  if (!withdrawal) {
    throw new AppError("Pending withdrawal request not found", 404);
  }

  withdrawal.status = status;
  withdrawal.processedAt = new Date();
  withdrawal.remarks = remarks;
  await withdrawal.save();

  if (status === "Rejected") {
    const refundedUser = await User.findByIdAndUpdate(
      withdrawal.user,
      { $inc: { tcoinBalance: withdrawal.amount } },
      { new: true }
    );

    if (refundedUser) {
      await QuotaTransaction.create({
        user: withdrawal.user,
        title: `Withdrawal Refund (${withdrawal.orderNumber})`,
        category: "withdrawal_refund",
        type: "credit",
        amount: withdrawal.amount,
        currency: "INR",
        balanceAfter: Number(refundedUser.tcoinBalance.toFixed(2)),
        referenceId: withdrawal._id,
      });
    }
  }

  return withdrawal;
};

module.exports = {
  createWithdrawal,
  listWithdrawals,
  adminUpdateWithdrawalStatus,
};
