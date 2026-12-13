"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  User,
  Crown,
  Ban,
  Unlock,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Coins,
  TrendingUp,
  Users,
  Landmark,
  Plus,
  Pencil,
  ShoppingBag,
  ArrowUpRight,
  Network,
  KeyRound,
  Phone,
  Calendar,
  Clock,
  Star,
  X,
  Eye,
  Sparkles,
  FileText,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppSelector } from "@/redux/hooks";
import AdminAuthGate from "@/components/dashboard/AdminAuthGate";
import PaginationBar from "@/components/dashboard/PaginationBar";
import {
  useGetAdminSettingsQuery,
  useGetAdminUserDetailQuery,
  useUpdateAdminUserMutation,
  useDeleteAdminUserMutation,
  useAddAdminUserBankMutation,
  useUpdateAdminUserBankMutation,
  useDeleteAdminUserBankMutation,
  useUpdateAdminOrderStatusMutation,
  useUpdateAdminWithdrawalStatusMutation,
  type AdminUserFullDetail,
} from "@/redux/api/adminApi";
import type { BankAccountRecord } from "@/redux/api/bankApi";
import {
  formatWithdrawalCopyDetails,
  getFullWithdrawalAccountNumber,
} from "@/redux/api/withdrawalApi";
import { extractErrorMessage } from "@/services/api";

type SectionTab =
  | "all"
  | "details"
  | "banks"
  | "orders"
  | "withdrawals"
  | "team";

const POPULAR_BANKS = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "Punjab National Bank",
  "Bank of Baroda",
  "Canara Bank",
  "Union Bank of India",
  "IndusInd Bank",
  "Yes Bank",
  "IDFC First Bank",
  "Paytm Payments Bank",
  "Airtel Payments Bank",
];

function formatInr(num: number | undefined) {
  return (num || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDateTime(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface UserDetailsEditCardProps {
  user: AdminUserFullDetail["user"];
  isSelf: boolean;
  globalMinWithdrawal: number;
  onToast: (text: string, type?: "success" | "error") => void;
}

function UserDetailsEditCard({
  user,
  isSelf,
  globalMinWithdrawal,
  onToast,
}: UserDetailsEditCardProps) {
  const [username, setUsername] = useState(user.username);
  const [mobileNumber, setMobileNumber] = useState(user.mobileNumber);
  const [role, setRole] = useState<"user" | "admin">(user.role);
  const [isVip, setIsVip] = useState(Boolean(user.isVip));
  const [isVerified, setIsVerified] = useState(Boolean(user.isVerified));
  const [isBlocked, setIsBlocked] = useState(Boolean(user.isBlocked));
  const [needWithdrawAmount, setNeedWithdrawAmount] = useState(
    user.needWithdrawAmount && user.needWithdrawAmount > 0
      ? String(user.needWithdrawAmount)
      : ""
  );
  const [newPassword, setNewPassword] = useState("");
  const [adjMode, setAdjMode] = useState<"none" | "credit" | "debit">("none");
  const [adjAmount, setAdjAmount] = useState("");
  const [adjReason, setAdjReason] = useState("");

  const [updateUser, { isLoading }] = useUpdateAdminUserMutation();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (username.trim().length < 3) {
      onToast("Username must be at least 3 characters", "error");
      return;
    }
    if (!/^\d{10}$/.test(mobileNumber.trim())) {
      onToast("Mobile number must be exactly 10 digits", "error");
      return;
    }
    if (newPassword.trim() && newPassword.trim().length < 6) {
      onToast("New password must be at least 6 characters", "error");
      return;
    }

    let balanceAdjustment: number | undefined;
    if (adjMode !== "none" && adjAmount.trim() !== "") {
      const parsed = Number(adjAmount);
      if (Number.isNaN(parsed) || parsed <= 0) {
        onToast("Enter a valid positive wallet adjustment amount", "error");
        return;
      }
      balanceAdjustment = adjMode === "credit" ? parsed : -parsed;
    }

    const parsedNeedWithdraw =
      needWithdrawAmount.trim() === "" ? 0 : Number(needWithdrawAmount);
    if (Number.isNaN(parsedNeedWithdraw) || parsedNeedWithdraw < 0) {
      onToast("Enter a valid Need Withdraw Amount (0 or greater)", "error");
      return;
    }

    try {
      await updateUser({
        id: user._id,
        username: username.trim(),
        mobileNumber: mobileNumber.trim(),
        role,
        isVip,
        isVerified,
        isBlocked,
        needWithdrawAmount: parsedNeedWithdraw,
        ...(newPassword.trim() ? { newPassword: newPassword.trim() } : {}),
        ...(balanceAdjustment !== undefined
          ? {
              balanceAdjustment,
              adjustmentReason:
                adjReason.trim() ||
                (balanceAdjustment > 0
                  ? "Admin Manual Wallet Credit"
                  : "Admin Manual Wallet Debit"),
            }
          : {}),
      }).unwrap();

      setNewPassword("");
      setAdjMode("none");
      setAdjAmount("");
      setAdjReason("");
      onToast("User details updated successfully!", "success");
    } catch (err) {
      onToast(extractErrorMessage(err, "Failed to update user details"), "error");
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900">
              User Profile & Wallet Controls
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Edit identity, privileges, account status, password, or TCoin wallet balance
            </p>
          </div>
        </div>
        <span className="text-[11px] font-bold text-slate-400 font-mono">
          UID #{user.uid}
        </span>
      </div>

      <div className="p-6 space-y-6">
        {/* Basic Identity & Withdrawal Threshold Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Mobile Number (+91)
            </label>
            <div className="relative flex items-center">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                type="tel"
                maxLength={10}
                value={mobileNumber}
                onChange={(e) =>
                  setMobileNumber(e.target.value.replace(/\D/g, ""))
                }
                placeholder="10-digit mobile"
                className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 pl-10 pr-3.5 text-sm font-bold text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-orange-500" />
              <span>Need Withdraw Amount (₹)</span>
            </label>
            <input
              type="number"
              min={0}
              step="1"
              value={needWithdrawAmount}
              onChange={(e) => setNeedWithdrawAmount(e.target.value)}
              placeholder={`Global min ₹${globalMinWithdrawal}`}
              className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none transition-colors"
            />
            <p className="text-[10.5px] text-slate-400 font-medium">
              Leave empty/0 to use global min (₹{globalMinWithdrawal.toLocaleString("en-IN")})
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5 text-orange-500" />
              <span>Reset Password (Optional)</span>
            </label>
            <input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep unchanged"
              className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-semibold text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Role & Status Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-extrabold text-slate-800">
                Account Role
              </p>
              <p className="text-[11px] text-slate-400">
                {isSelf ? "Cannot demote self" : "User or Admin"}
              </p>
            </div>
            <select
              value={role}
              disabled={isSelf}
              onChange={(e) => setRole(e.target.value as "user" | "admin")}
              className="h-9 rounded-xl bg-white border border-slate-200 px-2.5 text-xs font-extrabold text-slate-800 focus:border-orange-500 focus:outline-none disabled:opacity-60"
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <label className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-center justify-between cursor-pointer hover:border-amber-200 transition-colors">
            <div>
              <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 text-amber-500" />
                <span>VIP Status</span>
              </p>
              <p className="text-[11px] text-slate-400">Priority rewards</p>
            </div>
            <input
              type="checkbox"
              checked={isVip}
              onChange={(e) => setIsVip(e.target.checked)}
              className="w-4 h-4 accent-orange-600 rounded"
            />
          </label>

          <label className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-center justify-between cursor-pointer hover:border-emerald-200 transition-colors">
            <div>
              <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Verified Account</span>
              </p>
              <p className="text-[11px] text-slate-400">Mobile verified</p>
            </div>
            <input
              type="checkbox"
              checked={isVerified}
              onChange={(e) => setIsVerified(e.target.checked)}
              className="w-4 h-4 accent-emerald-600 rounded"
            />
          </label>

          <label
            className={`rounded-2xl border p-3.5 flex items-center justify-between transition-colors ${
              isBlocked
                ? "bg-rose-50/70 border-rose-200"
                : "bg-slate-50 border-slate-200/80"
            } ${isSelf ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
          >
            <div>
              <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1">
                <Ban className="w-3.5 h-3.5 text-rose-500" />
                <span>Block Access</span>
              </p>
              <p className="text-[11px] text-slate-400">
                {isBlocked ? "Currently Blocked" : "Account Active"}
              </p>
            </div>
            <input
              type="checkbox"
              disabled={isSelf}
              checked={isBlocked}
              onChange={(e) => setIsBlocked(e.target.checked)}
              className="w-4 h-4 accent-rose-600 rounded"
            />
          </label>
        </div>

        {/* Manual Wallet Credit / Debit Adjustment */}
        <div className="rounded-2xl bg-orange-50/50 border border-orange-200/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-orange-600" />
                <span>Manual TCoin Balance Adjustment (Optional)</span>
              </p>
              <p className="text-[11px] text-slate-500">
                Current Balance:{" "}
                <strong className="text-slate-900">
                  ₹{formatInr(user.tcoinBalance)}
                </strong>
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 gap-1">
              {(
                [
                  { id: "none", label: "No Change" },
                  { id: "credit", label: "+ Credit INR" },
                  { id: "debit", label: "- Debit INR" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAdjMode(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all ${
                    adjMode === opt.id
                      ? opt.id === "debit"
                        ? "bg-rose-600 text-white"
                        : opt.id === "credit"
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-800 text-white"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {adjMode !== "none" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">
                  {adjMode === "credit"
                    ? "Amount to Credit (₹)"
                    : "Amount to Deduct (₹)"}
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={adjAmount}
                  onChange={(e) => setAdjAmount(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full h-10 rounded-xl bg-white border border-slate-200 px-3 text-sm font-bold text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">
                  Ledger Note / Reason
                </label>
                <input
                  type="text"
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder="e.g. Promotional bonus / Balance correction"
                  className="w-full h-10 rounded-xl bg-white border border-slate-200 px-3 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isLoading}
            className="h-11 px-6 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold shadow-md shadow-orange-500/20 hover:brightness-105 transition-all disabled:opacity-60"
          >
            {isLoading ? "Saving Changes..." : "Save User Details"}
          </button>
        </div>
      </div>
    </form>
  );
}

interface BankFormModalProps {
  userId: string;
  initialBank?: BankAccountRecord | null;
  onClose: () => void;
  onToast: (text: string, type?: "success" | "error") => void;
}

function BankFormModal({
  userId,
  initialBank,
  onClose,
  onToast,
}: BankFormModalProps) {
  const isEdit = Boolean(initialBank);
  const [bankName, setBankName] = useState(initialBank?.bankName || "");
  const [accountHolder, setAccountHolder] = useState(
    initialBank?.accountHolder || ""
  );
  const [accountNumber, setAccountNumber] = useState(
    initialBank?.accountNumber || ""
  );
  const [ifscCode, setIfscCode] = useState(initialBank?.ifscCode || "");
  const [upiId, setUpiId] = useState(initialBank?.upiId || "");
  const [isPrimary, setIsPrimary] = useState(
    initialBank ? Boolean(initialBank.isPrimary) : true
  );

  const [addBank, { isLoading: isAdding }] = useAddAdminUserBankMutation();
  const [updateBank, { isLoading: isUpdating }] =
    useUpdateAdminUserBankMutation();

  const isSaving = isAdding || isUpdating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (bankName.trim().length < 2) {
      onToast("Please enter a valid bank name", "error");
      return;
    }
    if (accountHolder.trim().length < 2) {
      onToast("Please enter account holder name", "error");
      return;
    }
    if (!/^\d{8,20}$/.test(accountNumber.trim())) {
      onToast("Account number must be 8 to 20 digits", "error");
      return;
    }
    if (ifscCode.trim().length < 6) {
      onToast("Please enter a valid IFSC code", "error");
      return;
    }
    if (!/^[\w.-]+@[\w.-]+$/.test(upiId.trim().toLowerCase())) {
      onToast("Please enter a valid UPI ID (e.g. name@upi)", "error");
      return;
    }

    const payload = {
      bankName: bankName.trim(),
      accountHolder: accountHolder.trim(),
      accountNumber: accountNumber.trim(),
      ifscCode: ifscCode.trim().toUpperCase(),
      upiId: upiId.trim().toLowerCase(),
      isPrimary,
    };

    try {
      if (isEdit && initialBank) {
        await updateBank({
          userId,
          bankId: initialBank._id,
          ...payload,
        }).unwrap();
        onToast("Bank details updated successfully!", "success");
      } else {
        await addBank({
          userId,
          ...payload,
        }).unwrap();
        onToast("New bank account added for user!", "success");
      }
      onClose();
    } catch (err) {
      onToast(extractErrorMessage(err, "Failed to save bank details"), "error");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                {isEdit ? "Edit Bank Account Details" : "Add Bank Account"}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {isEdit
                  ? "Update payout bank & UPI information for this user"
                  : "Link a new payout bank & UPI account for this user"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Bank Name
            </label>
            <input
              type="text"
              list="admin-indian-banks"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Select or type bank name (e.g. HDFC Bank)"
              className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none"
            />
            <datalist id="admin-indian-banks">
              {POPULAR_BANKS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Account Holder Name
              </label>
              <input
                type="text"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                placeholder="Full name as per bank"
                className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Account Number (8–20 digits)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={20}
                value={accountNumber}
                onChange={(e) =>
                  setAccountNumber(e.target.value.replace(/\D/g, ""))
                }
                placeholder="Enter full account number"
                className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-mono font-bold text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                IFSC Code
              </label>
              <input
                type="text"
                maxLength={15}
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                placeholder="e.g. HDFC0001234"
                className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-mono font-bold text-slate-900 uppercase focus:bg-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">UPI ID</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value.toLowerCase())}
                placeholder="e.g. username@okhdfcbank"
                className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-orange-50/60 border border-orange-200/70 cursor-pointer">
            <div>
              <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
                <span>Set as Primary Payout Account</span>
              </p>
              <p className="text-[11px] text-slate-500">
                Default destination for new withdrawal requests
              </p>
            </div>
            <input
              type="checkbox"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
              className="w-4 h-4 accent-orange-600 rounded"
            />
          </label>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold shadow-md shadow-orange-500/20 hover:brightness-105 transition-all disabled:opacity-60"
            >
              {isSaving
                ? "Saving..."
                : isEdit
                ? "Update Bank Details"
                : "Add Bank Account"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function UserDetailInner() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = params?.id || "";
  const fromParam = searchParams.get("from");

  const { user: currentAdmin, isAuthenticated, isInitialized } = useAppSelector(
    (state) => state.auth
  );

  const [activeTab, setActiveTab] = useState<SectionTab>("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "All" | "Confirming" | "Completed" | "Cancel"
  >("All");
  const [withdrawalStatusFilter, setWithdrawalStatusFilter] = useState<
    "All" | "Pending" | "Processing" | "Completed" | "Rejected"
  >("All");
  const [teamLevelFilter, setTeamLevelFilter] = useState<
    "All" | 1 | 2 | 3
  >("All");

  // Pagination state per section
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerPageSize, setLedgerPageSize] = useState(8);
  const [bankPage, setBankPage] = useState(1);
  const [bankPageSize, setBankPageSize] = useState(4);
  const [orderPage, setOrderPage] = useState(1);
  const [orderPageSize, setOrderPageSize] = useState(10);
  const [withdrawalPage, setWithdrawalPage] = useState(1);
  const [withdrawalPageSize, setWithdrawalPageSize] = useState(10);
  const [teamPage, setTeamPage] = useState(1);
  const [teamPageSize, setTeamPageSize] = useState(10);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [bankModal, setBankModal] = useState<
    { mode: "add" } | { mode: "edit"; bank: BankAccountRecord } | null
  >(null);
  const [deletingBank, setDeletingBank] = useState<BankAccountRecord | null>(
    null
  );
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(false);

  const [toast, setToast] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3200);
  };

  const isAdminSession = isAuthenticated && currentAdmin?.role === "admin";

  const {
    data: detailRes,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetAdminUserDetailQuery(userId, {
    skip: !isAdminSession || !userId,
  });

  const { data: settingsRes } = useGetAdminSettingsQuery(undefined, {
    skip: !isAdminSession,
  });
  const globalMinWithdrawal = settingsRes?.data?.minWithdrawalAmountInr ?? 100;

  const [updateUser, { isLoading: isTogglingStatus }] =
    useUpdateAdminUserMutation();
  const [deleteUser, { isLoading: isDeletingUser }] =
    useDeleteAdminUserMutation();
  const [deleteBank, { isLoading: isDeletingBank }] =
    useDeleteAdminUserBankMutation();
  const [updateOrderStatus, { isLoading: isUpdatingOrder }] =
    useUpdateAdminOrderStatusMutation();
  const [updateWithdrawalStatus, { isLoading: isUpdatingWithdrawal }] =
    useUpdateAdminWithdrawalStatusMutation();

  const handleCopy = (value: string, key: string, label: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    showToast(`${label} copied!`, "success");
    setTimeout(() => setCopiedKey(null), 1800);
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen w-full bg-[#f8fafc] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-3 border-orange-500 border-t-transparent animate-spin" />
          <p className="text-xs font-bold text-slate-500">
            Verifying Admin Session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAdminSession) {
    return <AdminAuthGate />;
  }

  const detail = detailRes?.data;
  const targetUser = detail?.user;
  const isSelf = Boolean(
    targetUser && currentAdmin && targetUser._id === currentAdmin._id
  );
  const backTab =
    fromParam === "admins" || (!fromParam && targetUser?.role === "admin")
      ? "admins"
      : "users";

  const handleQuickBlockToggle = async () => {
    if (!targetUser) return;
    if (isSelf) {
      showToast("You cannot block your own admin account", "error");
      return;
    }
    const nextBlocked = !targetUser.isBlocked;
    try {
      await updateUser({
        id: targetUser._id,
        isBlocked: nextBlocked,
      }).unwrap();
      showToast(
        nextBlocked
          ? `${targetUser.username} has been blocked`
          : `${targetUser.username} has been unblocked`,
        "success"
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to update block status"), "error");
    }
  };

  const handleDeleteAccount = async () => {
    if (!targetUser) return;
    try {
      await deleteUser(targetUser._id).unwrap();
      router.push(`/dashboard?tab=${backTab}`);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to delete account"), "error");
    }
  };

  const handleConfirmDeleteBank = async () => {
    if (!deletingBank || !targetUser) return;
    try {
      await deleteBank({
        userId: targetUser._id,
        bankId: deletingBank._id,
      }).unwrap();
      showToast("Bank account removed", "success");
      setDeletingBank(null);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to delete bank account"), "error");
    }
  };

  const handleOrderAction = async (
    orderId: string,
    status: "Completed" | "Cancel"
  ) => {
    try {
      await updateOrderStatus({ id: orderId, status }).unwrap();
      showToast(
        status === "Completed"
          ? "Order settled & credited to user wallet!"
          : "Order cancelled",
        "success"
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to update order"), "error");
    }
  };

  const handleWithdrawalAction = async (
    withdrawalId: string,
    status: "Processing" | "Completed" | "Rejected"
  ) => {
    try {
      await updateWithdrawalStatus({
        id: withdrawalId,
        status,
        remarks:
          status === "Processing"
            ? "Payout currently processing via Bank/UPI"
            : status === "Completed"
            ? "Payout settled via Bank/UPI"
            : "Rejected by admin & refunded to TCoin balance",
      }).unwrap();
      showToast(
        status === "Processing"
          ? "Withdrawal marked as Processing!"
          : status === "Completed"
          ? "Withdrawal marked as Success!"
          : "Withdrawal rejected & refunded to wallet",
        "success"
      );
    } catch (err) {
      showToast(
        extractErrorMessage(err, "Failed to update withdrawal"),
        "error"
      );
    }
  };

  const allLedger = detail?.quotaHistory || [];
  const totalLedgerPages = Math.max(
    1,
    Math.ceil(allLedger.length / ledgerPageSize)
  );
  const safeLedgerPage = Math.min(ledgerPage, totalLedgerPages);
  const pagedLedger = allLedger.slice(
    (safeLedgerPage - 1) * ledgerPageSize,
    safeLedgerPage * ledgerPageSize
  );

  const allBanks = detail?.bankAccounts || [];
  const totalBankPages = Math.max(
    1,
    Math.ceil(allBanks.length / bankPageSize)
  );
  const safeBankPage = Math.min(bankPage, totalBankPages);
  const pagedBanks = allBanks.slice(
    (safeBankPage - 1) * bankPageSize,
    safeBankPage * bankPageSize
  );

  const filteredOrders = (detail?.buyOrders || []).filter((o) =>
    orderStatusFilter === "All" ? true : o.status === orderStatusFilter
  );
  const totalOrderPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / orderPageSize)
  );
  const safeOrderPage = Math.min(orderPage, totalOrderPages);
  const pagedOrders = filteredOrders.slice(
    (safeOrderPage - 1) * orderPageSize,
    safeOrderPage * orderPageSize
  );

  const filteredWithdrawals = (detail?.withdrawals || []).filter((w) =>
    withdrawalStatusFilter === "All"
      ? true
      : w.status === withdrawalStatusFilter
  );
  const totalWithdrawalPages = Math.max(
    1,
    Math.ceil(filteredWithdrawals.length / withdrawalPageSize)
  );
  const safeWithdrawalPage = Math.min(withdrawalPage, totalWithdrawalPages);
  const pagedWithdrawals = filteredWithdrawals.slice(
    (safeWithdrawalPage - 1) * withdrawalPageSize,
    safeWithdrawalPage * withdrawalPageSize
  );

  const filteredTeamMembers = (detail?.team.sponsoredMembers || []).filter(
    (m) => (teamLevelFilter === "All" ? true : m.level === teamLevelFilter)
  );
  const totalTeamPages = Math.max(
    1,
    Math.ceil(filteredTeamMembers.length / teamPageSize)
  );
  const safeTeamPage = Math.min(teamPage, totalTeamPages);
  const pagedTeamMembers = filteredTeamMembers.slice(
    (safeTeamPage - 1) * teamPageSize,
    safeTeamPage * teamPageSize
  );

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] text-slate-900 pb-14">
      {/* Global Toast (z-[100] above modals) */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className={`fixed top-5 right-5 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-extrabold ${
              toast.type === "success"
                ? "bg-white border-emerald-200 text-emerald-700"
                : "bg-white border-rose-200 text-rose-600"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={`/dashboard?tab=${backTab}`}
              className="h-10 px-3.5 rounded-xl bg-slate-100 hover:bg-orange-50 hover:text-orange-600 text-slate-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                Back to {backTab === "admins" ? "Admins" : "Users"}
              </span>
            </Link>

            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 font-semibold truncate">
              <span>/</span>
              <span>Admin Control</span>
              <span>/</span>
              <span className="text-slate-800 font-extrabold truncate">
                {targetUser ? `${targetUser.username} (#${targetUser.uid})` : "Account Profile"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {isLoading ? (
          <div className="rounded-3xl bg-white border border-slate-200/80 p-16 flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-full border-3 border-orange-500 border-t-transparent animate-spin" />
            <p className="text-sm font-bold text-slate-500">
              Loading complete user profile, bank accounts, orders & team...
            </p>
          </div>
        ) : error || !detail || !targetUser ? (
          <div className="rounded-3xl bg-white border border-rose-200 p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-black text-slate-900">
              Account Not Found
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {extractErrorMessage(
                error,
                "Could not load this account. It may have been deleted."
              )}
            </p>
            <Link
              href={`/dashboard?tab=${backTab}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-extrabold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Dashboard</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Hero Profile Banner & Quick Actions */}
            <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 border-b border-slate-100">
                <div className="flex items-start sm:items-center gap-4">
                  <div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center font-black text-2xl shrink-0 shadow-md ${
                      targetUser.isBlocked
                        ? "bg-rose-100 text-rose-600"
                        : targetUser.role === "admin"
                        ? "bg-gradient-to-br from-slate-800 to-slate-950 text-white"
                        : "bg-gradient-to-br from-[#ff7a18] to-[#ea580c] text-white"
                    }`}
                  >
                    {targetUser.username.slice(0, 1).toUpperCase()}
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        {targetUser.username}
                      </h1>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-mono font-bold">
                        UID #{targetUser.uid}
                      </span>
                      {targetUser.role === "admin" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[11px] font-extrabold">
                          <ShieldCheck className="w-3 h-3" />
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-extrabold">
                          <User className="w-3 h-3" />
                          User
                        </span>
                      )}
                      {targetUser.isVip && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-extrabold">
                          <Crown className="w-3 h-3" />
                          VIP
                        </span>
                      )}
                      {targetUser.isBlocked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-extrabold">
                          <Ban className="w-3 h-3" />
                          Blocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold">
                          <CheckCircle2 className="w-3 h-3" />
                          Active
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-semibold">
                      <span className="inline-flex items-center gap-1 text-slate-700 font-bold">
                        <Phone className="w-3.5 h-3.5 text-orange-500" />
                        +91 {targetUser.mobileNumber}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            targetUser.inviteCode,
                            "invite",
                            "Invite code"
                          )
                        }
                        className="inline-flex items-center gap-1 text-orange-600 hover:underline font-mono font-bold"
                      >
                        <span>Invite: {targetUser.inviteCode}</span>
                        {copiedKey === "invite" ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>

                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Joined {formatDateTime(targetUser.createdAt)}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        Last Login {formatDateTime(targetUser.lastLoginAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Block / Unblock & Delete Account Controls */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={isSelf || isTogglingStatus}
                    onClick={handleQuickBlockToggle}
                    className={`h-10 px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                      targetUser.isBlocked
                        ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                        : "bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100"
                    }`}
                  >
                    {targetUser.isBlocked ? (
                      <>
                        <Unlock className="w-4 h-4" />
                        <span>Unblock Account</span>
                      </>
                    ) : (
                      <>
                        <Ban className="w-4 h-4" />
                        <span>Block Account</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={() => setConfirmDeleteUser(true)}
                    className="h-10 px-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Account</span>
                  </button>
                </div>
              </div>

              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-slate-50/40">
                <div className="p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
                    <span>TCoin Wallet Balance</span>
                    <Wallet className="w-4 h-4 text-orange-500" />
                  </div>
                  <p className="text-xl font-black text-slate-900">
                    ₹{formatInr(targetUser.tcoinBalance)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 font-semibold">
                    Need Withdraw: ₹
                    {(targetUser.needWithdrawAmount &&
                    targetUser.needWithdrawAmount > 0
                      ? targetUser.needWithdrawAmount
                      : globalMinWithdrawal
                    ).toLocaleString("en-IN")}{" "}
                    {targetUser.needWithdrawAmount &&
                    targetUser.needWithdrawAmount > 0
                      ? "(Custom)"
                      : "(Global)"}
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
                    <span>USDT Balance</span>
                    <Coins className="w-4 h-4 text-emerald-500" />
                  </div>
                  <p className="text-xl font-black text-emerald-600">
                    {formatInr(targetUser.usdtBalance)} U
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {detail.buyOrders.length} total buy orders
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
                    <span>Total Lifetime Earnings</span>
                    <TrendingUp className="w-4 h-4 text-indigo-500" />
                  </div>
                  <p className="text-xl font-black text-slate-900">
                    ₹{formatInr(targetUser.totalEarnings)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {detail.withdrawals.length} withdrawal requests
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
                    <span>Joined Team Network</span>
                    <Users className="w-4 h-4 text-purple-500" />
                  </div>
                  <p className="text-xl font-black text-purple-700">
                    {detail.team.totalMembers} Members
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 font-semibold">
                    Commission: +₹{formatInr(detail.team.totalCommission)}
                  </p>
                </div>
              </div>
            </div>

            {/* Section Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {(
                [
                  { id: "all", label: "All Sections", icon: Sparkles },
                  { id: "details", label: "User Details", icon: User },
                  {
                    id: "banks",
                    label: `Bank Details (${detail.bankAccounts.length})`,
                    icon: Landmark,
                  },
                  {
                    id: "orders",
                    label: `Buy History (${detail.buyOrders.length})`,
                    icon: ShoppingBag,
                  },
                  {
                    id: "withdrawals",
                    label: `Withdrawal History (${detail.withdrawals.length})`,
                    icon: ArrowUpRight,
                  },
                  {
                    id: "team",
                    label: `Joined Team (${detail.team.totalMembers})`,
                    icon: Network,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`h-10 px-4 rounded-2xl text-xs font-extrabold inline-flex items-center gap-2 whitespace-nowrap transition-all shrink-0 ${
                      isActive
                        ? "bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white shadow-md shadow-orange-500/20"
                        : "bg-white border border-slate-200 text-slate-600 hover:border-orange-200 hover:text-orange-600"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 1. USER DETAILS & WALLET ADJUSTMENT */}
            {(activeTab === "all" || activeTab === "details") && (
              <div className="space-y-6">
                <UserDetailsEditCard
                  key={`${targetUser._id}-${targetUser.username}-${targetUser.mobileNumber}-${targetUser.role}-${Boolean(targetUser.isVip)}-${Boolean(targetUser.isVerified)}-${Boolean(targetUser.isBlocked)}-${targetUser.needWithdrawAmount ?? 0}-${globalMinWithdrawal}`}
                  user={targetUser}
                  isSelf={isSelf}
                  globalMinWithdrawal={globalMinWithdrawal}
                  onToast={showToast}
                />

                {/* Recent Wallet / Quota Ledger */}
                {detail.quotaHistory.length > 0 && (
                  <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-orange-600" />
                        <h3 className="text-sm font-black text-slate-900">
                          Recent Wallet Ledger ({detail.quotaHistory.length})
                        </h3>
                      </div>
                      <span className="text-[11px] font-bold text-slate-400">
                        Credits, Debits, Bonuses & Adjustments
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                            <th className="py-2.5 px-5">Transaction</th>
                            <th className="py-2.5 px-4">Category</th>
                            <th className="py-2.5 px-4">Amount</th>
                            <th className="py-2.5 px-4">Balance After</th>
                            <th className="py-2.5 px-5">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {pagedLedger.map((tx) => (
                            <tr key={tx._id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-5 font-bold text-slate-800">
                                {tx.title}
                              </td>
                              <td className="py-2.5 px-4">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10.5px] font-bold uppercase">
                                  {tx.category}
                                </span>
                              </td>
                              <td
                                className={`py-2.5 px-4 font-extrabold ${
                                  tx.type === "credit"
                                    ? "text-emerald-600"
                                    : "text-rose-600"
                                }`}
                              >
                                {tx.type === "credit" ? "+" : "-"}₹
                                {formatInr(tx.amount)}
                              </td>
                              <td className="py-2.5 px-4 font-bold text-slate-700">
                                ₹{formatInr(tx.balanceAfter)}
                              </td>
                              <td className="py-2.5 px-5 text-slate-400">
                                {formatDateTime(tx.createdAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      page={safeLedgerPage}
                      totalPages={totalLedgerPages}
                      totalItems={allLedger.length}
                      pageSize={ledgerPageSize}
                      pageSizeOptions={[5, 8, 15, 30]}
                      onPageChange={setLedgerPage}
                      onPageSizeChange={(next) => {
                        setLedgerPageSize(next);
                        setLedgerPage(1);
                      }}
                      itemLabel="ledger entries"
                    />
                  </div>
                )}
              </div>
            )}

            {/* 2. BANK DETAILS (VIEW, ADD, EDIT, DELETE) */}
            {(activeTab === "all" || activeTab === "banks") && (
              <section className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                      <Landmark className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-slate-900">
                        Linked Bank & UPI Details ({detail.bankAccounts.length})
                      </h2>
                      <p className="text-xs text-slate-500 font-medium">
                        View full account numbers, edit bank/UPI details, or add a payout bank
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setBankModal({ mode: "add" })}
                    className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm hover:brightness-105 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Bank Account</span>
                  </button>
                </div>

                <div className="p-6">
                  {detail.bankAccounts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-2">
                      <Landmark className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-600">
                        No Bank Accounts Linked Yet
                      </p>
                      <p className="text-xs text-slate-400">
                        Click &ldquo;Add Bank Account&rdquo; above to add payout bank & UPI details for this user.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {pagedBanks.map((bank) => (
                        <div
                          key={bank._id}
                          className={`rounded-2xl border p-5 space-y-4 transition-all ${
                            bank.isPrimary
                              ? "bg-orange-50/30 border-orange-200"
                              : "bg-slate-50/60 border-slate-200/80"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-sm font-black text-slate-900">
                                  {bank.bankName}
                                </h3>
                                {bank.isPrimary && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[10.5px] font-extrabold">
                                    <Star className="w-2.5 h-2.5 fill-orange-600" />
                                    Primary
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-bold text-slate-600 mt-0.5">
                                Holder: {bank.accountHolder}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setBankModal({ mode: "edit", bank })
                                }
                                className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-orange-300 text-slate-700 hover:text-orange-600 text-xs font-extrabold inline-flex items-center gap-1 transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingBank(bank)}
                                className="p-1.5 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
                                title="Delete Bank Account"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                            <div className="rounded-xl bg-white border border-slate-200/80 p-2.5">
                              <p className="text-[10px] font-bold uppercase text-slate-400">
                                Account Number
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    bank.accountNumber,
                                    `acc-${bank._id}`,
                                    "Account number"
                                  )
                                }
                                className="mt-0.5 font-mono font-extrabold text-slate-900 inline-flex items-center gap-1 hover:text-orange-600"
                              >
                                <span>{bank.accountNumber}</span>
                                {copiedKey === `acc-${bank._id}` ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3 text-slate-400" />
                                )}
                              </button>
                            </div>

                            <div className="rounded-xl bg-white border border-slate-200/80 p-2.5">
                              <p className="text-[10px] font-bold uppercase text-slate-400">
                                IFSC Code
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    bank.ifscCode,
                                    `ifsc-${bank._id}`,
                                    "IFSC code"
                                  )
                                }
                                className="mt-0.5 font-mono font-extrabold text-slate-900 inline-flex items-center gap-1 hover:text-orange-600"
                              >
                                <span>{bank.ifscCode}</span>
                                {copiedKey === `ifsc-${bank._id}` ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3 text-slate-400" />
                                )}
                              </button>
                            </div>

                            <div className="rounded-xl bg-white border border-slate-200/80 p-2.5">
                              <p className="text-[10px] font-bold uppercase text-slate-400">
                                UPI ID
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    bank.upiId,
                                    `upi-${bank._id}`,
                                    "UPI ID"
                                  )
                                }
                                className="mt-0.5 font-bold text-orange-600 inline-flex items-center gap-1 truncate max-w-full hover:underline"
                              >
                                <span className="truncate">{bank.upiId}</span>
                                {copiedKey === `upi-${bank._id}` ? (
                                  <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                                ) : (
                                  <Copy className="w-3 h-3 shrink-0" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {allBanks.length > 0 && (
                  <PaginationBar
                    page={safeBankPage}
                    totalPages={totalBankPages}
                    totalItems={allBanks.length}
                    pageSize={bankPageSize}
                    pageSizeOptions={[4, 8, 12]}
                    onPageChange={setBankPage}
                    onPageSizeChange={(next) => {
                      setBankPageSize(next);
                      setBankPage(1);
                    }}
                    itemLabel="bank accounts"
                  />
                )}
              </section>
            )}

            {/* 3. BUY HISTORY */}
            {(activeTab === "all" || activeTab === "orders") && (
              <section className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-slate-900">
                        Buy History ({detail.buyOrders.length})
                      </h2>
                      <p className="text-xs text-slate-500 font-medium">
                        All INR P2P & USDT TRC20 buy orders placed by this user
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(
                      ["All", "Confirming", "Completed", "Cancel"] as const
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setOrderStatusFilter(st);
                          setOrderPage(1);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                          orderStatusFilter === st
                            ? "bg-slate-900 text-white"
                            : "bg-white border border-slate-200 text-slate-600 hover:border-orange-200"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                        <th className="py-3 px-5">Order #</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Bonus / Return</th>
                        <th className="py-3 px-4">UTR / TX Reference</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-10 text-center text-slate-400 font-semibold"
                          >
                            No buy orders found for this filter.
                          </td>
                        </tr>
                      ) : (
                        pagedOrders.map((order) => (
                          <tr
                            key={order._id}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="py-3.5 px-5 font-mono font-bold text-slate-800">
                              {order.orderNumber}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                                  order.type === "USDT"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-orange-100 text-orange-700"
                                }`}
                              >
                                {order.type}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-extrabold text-slate-900">
                              {order.type === "USDT" ? (
                                <>
                                  {order.amount} U{" "}
                                  <span className="text-[11px] text-slate-400 font-semibold">
                                    (₹{formatInr(order.inrEquivalent)})
                                  </span>
                                </>
                              ) : (
                                `₹${formatInr(order.amount)}`
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-extrabold text-emerald-600">
                                +₹{formatInr(order.income)} ({order.percent}%)
                              </p>
                              <p className="text-[11px] text-slate-500 font-semibold">
                                Total: ₹{formatInr(order.totalReturn)}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600 max-w-[180px] truncate">
                              {order.utrOrTxHash ||
                                order.depositAddress ||
                                "—"}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                                  order.status === "Completed"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : order.status === "Confirming"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {order.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-500">
                              {formatDateTime(order.createdAt)}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              {order.status === "Confirming" ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isUpdatingOrder}
                                    onClick={() =>
                                      handleOrderAction(order._id, "Completed")
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold hover:bg-emerald-700 transition-colors"
                                  >
                                    Settle
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isUpdatingOrder}
                                    onClick={() =>
                                      handleOrderAction(order._id, "Cancel")
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-extrabold hover:bg-rose-100 transition-colors"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400 font-semibold">
                                  Finalized
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={safeOrderPage}
                  totalPages={totalOrderPages}
                  totalItems={filteredOrders.length}
                  pageSize={orderPageSize}
                  onPageChange={setOrderPage}
                  onPageSizeChange={(next) => {
                    setOrderPageSize(next);
                    setOrderPage(1);
                  }}
                  itemLabel="buy orders"
                />
              </section>
            )}

            {/* 4. WITHDRAWAL HISTORY */}
            {(activeTab === "all" || activeTab === "withdrawals") && (
              <section className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-slate-900">
                        Withdrawal History ({detail.withdrawals.length})
                      </h2>
                      <p className="text-xs text-slate-500 font-medium">
                        Sell / INR payout requests submitted by this user
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(
                      [
                        "All",
                        "Pending",
                        "Processing",
                        "Completed",
                        "Rejected",
                      ] as const
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setWithdrawalStatusFilter(st);
                          setWithdrawalPage(1);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                          withdrawalStatusFilter === st
                            ? "bg-slate-900 text-white"
                            : "bg-white border border-slate-200 text-slate-600 hover:border-orange-200"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                        <th className="py-3 px-5">Request #</th>
                        <th className="py-3 px-4">Bank & Holder</th>
                        <th className="py-3 px-4">IFSC & UPI</th>
                        <th className="py-3 px-4">Net Payout</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredWithdrawals.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-10 text-center text-slate-400 font-semibold"
                          >
                            No withdrawal records found for this filter.
                          </td>
                        </tr>
                      ) : (
                        pagedWithdrawals.map((wd) => (
                          <tr
                            key={wd._id}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="py-3.5 px-5 font-mono font-bold text-slate-800">
                              {wd.orderNumber}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-bold text-slate-900">
                                {wd.bankSnapshot?.bankName || "Bank"}
                              </p>
                              <p className="text-[11px] text-slate-600 font-semibold">
                                {wd.bankSnapshot?.accountHolder}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    getFullWithdrawalAccountNumber(wd),
                                    `wd-acc-${wd._id}`,
                                    "Account number"
                                  )
                                }
                                className="text-[11px] font-mono font-bold text-slate-800 inline-flex items-center gap-1 hover:text-orange-600 mt-0.5"
                              >
                                <span>
                                  A/C: {getFullWithdrawalAccountNumber(wd)}
                                </span>
                                <Copy className="w-3 h-3 text-slate-400" />
                              </button>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-mono font-bold text-slate-700">
                                {wd.bankSnapshot?.ifscCode}
                              </p>
                              {wd.bankSnapshot?.upiId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopy(
                                      wd.bankSnapshot.upiId,
                                      `wd-upi-${wd._id}`,
                                      "UPI ID"
                                    )
                                  }
                                  className="text-[11px] font-bold text-orange-600 inline-flex items-center gap-1 hover:underline"
                                >
                                  <span>{wd.bankSnapshot.upiId}</span>
                                  <Copy className="w-3 h-3" />
                                </button>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-extrabold text-slate-900">
                                ₹{formatInr(wd.netAmount)}
                              </p>
                              {wd.fee > 0 && (
                                <p className="text-[11px] text-slate-400">
                                  Fee: ₹{formatInr(wd.fee)}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                                  wd.status === "Completed"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : wd.status === "Processing"
                                    ? "bg-sky-100 text-sky-700"
                                    : wd.status === "Pending"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-rose-100 text-rose-700"
                                }`}
                              >
                                {wd.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-500">
                              {formatDateTime(wd.createdAt)}
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopy(
                                      formatWithdrawalCopyDetails({
                                        ...wd,
                                        user: {
                                          uid: targetUser.uid,
                                          username: targetUser.username,
                                          mobileNumber: targetUser.mobileNumber,
                                        },
                                      }),
                                      `wd-all-${wd._id}`,
                                      "All withdrawal details"
                                    )
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-orange-50 border border-slate-200 text-slate-700 hover:text-orange-600 text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors"
                                >
                                  {copiedKey === `wd-all-${wd._id}` ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-600" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      <span>Copy Details</span>
                                    </>
                                  )}
                                </button>

                                {wd.status === "Pending" ||
                                wd.status === "Processing" ? (
                                  <>
                                    {wd.status === "Pending" && (
                                      <button
                                        type="button"
                                        disabled={isUpdatingWithdrawal}
                                        onClick={() =>
                                          handleWithdrawalAction(
                                            wd._id,
                                            "Processing"
                                          )
                                        }
                                        className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white text-[11px] font-extrabold hover:bg-sky-700 transition-colors"
                                      >
                                        Processing
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={isUpdatingWithdrawal}
                                      onClick={() =>
                                        handleWithdrawalAction(
                                          wd._id,
                                          "Completed"
                                        )
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold hover:bg-emerald-700 transition-colors"
                                    >
                                      Success
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isUpdatingWithdrawal}
                                      onClick={() =>
                                        handleWithdrawalAction(
                                          wd._id,
                                          "Rejected"
                                        )
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-extrabold hover:bg-rose-100 transition-colors"
                                    >
                                      Reject & Refund
                                    </button>
                                  </>
                                ) : (
                                  <span className="text-[11px] text-slate-400 font-semibold pl-1">
                                    {wd.remarks || "Processed"}
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={safeWithdrawalPage}
                  totalPages={totalWithdrawalPages}
                  totalItems={filteredWithdrawals.length}
                  pageSize={withdrawalPageSize}
                  onPageChange={setWithdrawalPage}
                  onPageSizeChange={(next) => {
                    setWithdrawalPageSize(next);
                    setWithdrawalPage(1);
                  }}
                  itemLabel="withdrawals"
                />
              </section>
            )}

            {/* 5. JOINED TEAM (UPLINE + 3-TIER NETWORK) */}
            {(activeTab === "all" || activeTab === "team") && (
              <section className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                      <Network className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-slate-900">
                        Joined Team & Referral Hierarchy (
                        {detail.team.totalMembers})
                      </h2>
                      <p className="text-xs text-slate-500 font-medium">
                        Upline sponsor and Level 1 / Level 2 / Level 3 downline members
                      </p>
                    </div>
                  </div>

                  {/* Upline Sponsor Pill */}
                  <div className="text-xs font-bold">
                    {targetUser.referredBy ? (
                      <Link
                        href={`/dashboard/users/${targetUser.referredBy._id}?from=users`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 hover:bg-purple-100 transition-colors"
                      >
                        <span>
                          Invited by: {targetUser.referredBy.username} (#
                          {targetUser.referredBy.uid})
                        </span>
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500">
                        Direct Registration (No Upline)
                      </span>
                    )}
                  </div>
                </div>

                {/* 3-Tier Cards */}
                <div className="p-6 pb-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-2xl bg-orange-50/60 border border-orange-200/70 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-orange-700">
                        Level 1 • Direct (10%)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white text-orange-700 text-[11px] font-black">
                        {detail.team.tiers.level1.count} Members
                      </span>
                    </div>
                    <p className="text-lg font-black text-slate-900 mt-2">
                      +₹{formatInr(detail.team.tiers.level1.commission)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Commission earned from Lv.1
                    </p>
                  </div>

                  <div className="rounded-2xl bg-sky-50/60 border border-sky-200/70 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-sky-700">
                        Level 2 • Secondary (5%)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white text-sky-700 text-[11px] font-black">
                        {detail.team.tiers.level2.count} Members
                      </span>
                    </div>
                    <p className="text-lg font-black text-slate-900 mt-2">
                      +₹{formatInr(detail.team.tiers.level2.commission)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Commission earned from Lv.2
                    </p>
                  </div>

                  <div className="rounded-2xl bg-purple-50/60 border border-purple-200/70 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-purple-700">
                        Level 3 • Network (2%)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white text-purple-700 text-[11px] font-black">
                        {detail.team.tiers.level3.count} Members
                      </span>
                    </div>
                    <p className="text-lg font-black text-slate-900 mt-2">
                      +₹{formatInr(detail.team.tiers.level3.commission)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Commission earned from Lv.3
                    </p>
                  </div>
                </div>

                {/* Level Filter Bar */}
                <div className="px-6 pb-3 flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      { id: "All", label: "All Levels" },
                      { id: 1, label: "Level 1" },
                      { id: 2, label: "Level 2" },
                      { id: 3, label: "Level 3" },
                    ] as const
                  ).map((lv) => (
                    <button
                      key={String(lv.id)}
                      type="button"
                      onClick={() => {
                        setTeamLevelFilter(lv.id);
                        setTeamPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                        teamLevelFilter === lv.id
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {lv.label}
                    </button>
                  ))}
                </div>

                {/* Team Members Table */}
                <div className="overflow-x-auto border-t border-slate-100">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                        <th className="py-3 px-5">Member</th>
                        <th className="py-3 px-4">Mobile</th>
                        <th className="py-3 px-4">Tier Level</th>
                        <th className="py-3 px-4">TCoin Balance</th>
                        <th className="py-3 px-4">Commission Contributed</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Joined</th>
                        <th className="py-3 px-5 text-right">View</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredTeamMembers.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-10 text-center text-slate-400 font-semibold"
                          >
                            No joined team members found in this tier.
                          </td>
                        </tr>
                      ) : (
                        pagedTeamMembers.map((member) => (
                          <tr
                            key={member._id}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="py-3.5 px-5">
                              <p className="font-bold text-slate-900">
                                {member.username}
                              </p>
                              <p className="text-[11px] text-slate-400 font-mono">
                                UID #{member.uid}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-slate-700">
                              +91 {member.mobileNumber}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                                  member.level === 1
                                    ? "bg-orange-100 text-orange-700"
                                    : member.level === 2
                                    ? "bg-sky-100 text-sky-700"
                                    : "bg-purple-100 text-purple-700"
                                }`}
                              >
                                Level {member.level}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-800">
                              ₹{formatInr(member.tcoinBalance)}
                            </td>
                            <td className="py-3.5 px-4 font-extrabold text-emerald-600">
                              +₹{formatInr(member.commissionContributed)}
                            </td>
                            <td className="py-3.5 px-4">
                              {member.isBlocked ? (
                                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10.5px] font-extrabold">
                                  Blocked
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10.5px] font-extrabold">
                                  Active
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-slate-500">
                              {formatDateTime(member.joinedAt)}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <Link
                                href={`/dashboard/users/${member._id}?from=users`}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-extrabold hover:bg-orange-600 inline-flex items-center gap-1 transition-colors"
                              >
                                <Eye className="w-3 h-3" />
                                <span>View</span>
                              </Link>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={safeTeamPage}
                  totalPages={totalTeamPages}
                  totalItems={filteredTeamMembers.length}
                  pageSize={teamPageSize}
                  onPageChange={setTeamPage}
                  onPageSizeChange={(next) => {
                    setTeamPageSize(next);
                    setTeamPage(1);
                  }}
                  itemLabel="team members"
                />
              </section>
            )}
          </>
        )}
      </main>

      {/* Add / Edit Bank Account Modal */}
      <AnimatePresence>
        {bankModal && targetUser && (
          <BankFormModal
            key={
              bankModal.mode === "edit" ? bankModal.bank._id : "create-new-bank"
            }
            userId={targetUser._id}
            initialBank={bankModal.mode === "edit" ? bankModal.bank : null}
            onClose={() => setBankModal(null)}
            onToast={showToast}
          />
        )}
      </AnimatePresence>

      {/* Delete Bank Confirmation Modal */}
      <AnimatePresence>
        {deletingBank && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4"
            >
              <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Remove Bank Account?
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Delete{" "}
                  <strong className="text-slate-800">
                    {deletingBank.bankName}
                  </strong>{" "}
                  ({deletingBank.accountNumber}) from this user&apos;s linked banks?
                </p>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDeletingBank(null)}
                  className="flex-1 h-10 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingBank}
                  onClick={handleConfirmDeleteBank}
                  className="flex-1 h-10 rounded-xl bg-rose-600 text-white text-xs font-extrabold hover:bg-rose-700 disabled:opacity-60"
                >
                  {isDeletingBank ? "Removing..." : "Remove Bank"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete User Account Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteUser && targetUser && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Permanently Delete {targetUser.username}?
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  This will permanently remove{" "}
                  <strong className="text-slate-800">
                    {targetUser.username} (#{targetUser.uid})
                  </strong>{" "}
                  and unlink their bank accounts. Historical financial ledgers are retained for audit integrity.
                </p>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteUser(false)}
                  className="flex-1 h-11 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingUser}
                  onClick={handleDeleteAccount}
                  className="flex-1 h-11 rounded-2xl bg-rose-600 text-white text-xs font-extrabold hover:bg-rose-700 disabled:opacity-60"
                >
                  {isDeletingUser ? "Deleting..." : "Yes, Delete Account"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdminUserDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#f8fafc] flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-3 border-orange-500 border-t-transparent animate-spin" />
        </div>
      }
    >
      <UserDetailInner />
    </Suspense>
  );
}
