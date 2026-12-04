const mongoose = require("mongoose");

const bankAccountSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bankName: {
      type: String,
      required: [true, "Bank name is required"],
      trim: true,
      maxlength: 100,
    },
    accountHolder: {
      type: String,
      required: [true, "Account holder name is required"],
      trim: true,
      maxlength: 100,
    },
    accountNumber: {
      type: String,
      required: [true, "Bank account number is required"],
      trim: true,
      match: [/^\d{8,20}$/, "Account number must be 8 to 20 digits"],
    },
    ifscCode: {
      type: String,
      required: [true, "IFSC code is required"],
      uppercase: true,
      trim: true,
      minlength: 6,
      maxlength: 15,
    },
    upiId: {
      type: String,
      required: [true, "UPI ID is required"],
      trim: true,
      lowercase: true,
      match: [/^[\w.-]+@[\w.-]+$/, "Please provide a valid UPI ID"],
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

bankAccountSchema.index({ user: 1, isActive: 1, createdAt: -1 });

module.exports = mongoose.model("BankAccount", bankAccountSchema);
