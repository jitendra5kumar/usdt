"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  History,
  Landmark,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  Wallet,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import { useAppSelector } from "@/redux/hooks";
import { useGetMeQuery } from "@/redux/api/authApi";
import { useGetBanksQuery } from "@/redux/api/bankApi";
import { useGetMarketOverviewQuery } from "@/redux/api/orderApi";
import { useSubmitWithdrawalMutation } from "@/redux/api/withdrawalApi";
import { extractErrorMessage } from "@/services/api";

export default function SellPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  const { data: meRes } = useGetMeQuery(undefined, { skip: !isAuthenticated });
  const { data: marketRes } = useGetMarketOverviewQuery();
  const { data: banksRes } = useGetBanksQuery(undefined, {
    skip: !isAuthenticated,
  });
  const [submitWithdrawal, { isLoading: isSubmitting }] =
    useSubmitWithdrawalMutation();

  const availableBalanceNum =
    meRes?.data?.tcoinBalance ?? user?.tcoinBalance ?? 0;
  const availableBalance = availableBalanceNum.toFixed(2);
  const banks = banksRes?.data ?? [];

  const globalMinWithdrawal =
    marketRes?.data?.withdrawal?.minWithdrawalAmountInr ?? 100;
  const userCustomMin =
    meRes?.data?.user?.needWithdrawAmount ?? user?.needWithdrawAmount ?? 0;
  const minRequiredWithdrawal =
    userCustomMin > 0 ? userCustomMin : globalMinWithdrawal;

  const [userSelectedBankId, setSelectedBankId] = useState<string>("");
  const [withdrawalAmount, setWithdrawalAmount] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const selectedBankId =
    userSelectedBankId && banks.some((b) => b._id === userSelectedBankId)
      ? userSelectedBankId
      : banks.find((b) => b.isPrimary)?._id || banks[0]?._id || "";

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericVal = parseFloat(withdrawalAmount);

    if (!withdrawalAmount || isNaN(numericVal) || numericVal <= 0) {
      showToast("Please enter a valid withdrawal amount");
      return;
    }
    if (numericVal < minRequiredWithdrawal) {
      showToast(
        `Minimum withdrawal amount is ₹${minRequiredWithdrawal.toLocaleString("en-IN")}`
      );
      return;
    }
    if (banks.length === 0) {
      showToast("Please register an active bank account first");
      return;
    }
    if (numericVal > availableBalanceNum) {
      showToast("Insufficient balance for withdrawal");
      return;
    }

    try {
      const response = await submitWithdrawal({
        amount: numericVal,
        bankAccountId: selectedBankId || banks[0]._id,
      }).unwrap();

      setWithdrawalAmount("");
      showToast(
        response.message || "Withdrawal request submitted to P2P Match Queue!"
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to submit withdrawal"));
    }
  };

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 pb-28 select-none font-sans overflow-x-hidden">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border border-orange-200 bg-white text-slate-800 text-sm font-semibold w-[90%] max-w-[390px]"
          >
            <CheckCircle2 className="w-5 h-5 text-orange-500 shrink-0" />
            <span className="flex-1">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-600 flex items-center justify-center active:scale-95 transition-all"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[17px] font-extrabold text-slate-900 tracking-tight">
            Sell / Withdraw TCoin
          </h1>
        </div>

        {/* Sell History Button */}
        <Link
          href="/sell-history"
          className="h-9 px-3 rounded-xl bg-orange-50 text-orange-600 text-xs font-bold flex items-center gap-1.5 hover:bg-orange-100 transition-colors"
          aria-label="Sell History"
        >
          <History className="w-4 h-4" />
          <span>History</span>
        </Link>
      </div>

      {/* Main Content */}
      <div className="px-4 pt-4 space-y-4">
        {/* 1. Orange Gradient Available Balance Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#ea580c] p-5 text-white shadow-[0_12px_30px_rgba(249,115,22,0.25)] relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 pointer-events-none" />
          <div className="flex items-center gap-2 text-orange-100 text-[12px] font-bold uppercase tracking-wider">
            <Wallet className="w-4 h-4" />
            <span>Available Balance</span>
          </div>
          <div className="text-[34px] font-black tracking-tight mt-1">
            ₹{availableBalance}
          </div>
          <p className="text-[11.5px] text-orange-100/90 mt-1">
            24/7 Direct Bank & UPI P2P Settlement
          </p>
        </div>

        {/* 2. Form Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] space-y-5">
          {/* Receiving Bank Account */}
          <div className="space-y-2.5">
            <label className="text-[13px] font-extrabold text-slate-800">
              Receiving Bank Account
            </label>

            {banks.length === 0 ? (
              <div className="rounded-2xl bg-rose-50 border border-rose-200/80 p-3.5">
                <p className="text-[12.5px] text-rose-600 font-semibold leading-relaxed">
                  No active bank account found. Please link a verified bank account to receive P2P payouts.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {banks.map((bank) => {
                  const isSelected = selectedBankId === bank._id;
                  return (
                    <button
                      key={bank._id}
                      type="button"
                      onClick={() => setSelectedBankId(bank._id)}
                      className={`w-full rounded-2xl p-3.5 border text-left transition-all flex items-center justify-between ${
                        isSelected
                          ? "bg-orange-50/70 border-orange-300"
                          : "bg-slate-50 border-slate-200 hover:border-orange-200"
                      }`}
                    >
                      <div>
                        <p className="text-[13.5px] font-extrabold text-slate-900">
                          {bank.bankName}
                        </p>
                        <p className="text-[11.5px] text-slate-500 font-mono mt-0.5">
                          •••• {bank.accountNumber.slice(-4)} • {bank.upiId}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold ${
                          isSelected
                            ? "bg-orange-500 text-white"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {isSelected ? "Selected" : "Select"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <Link
              href="/bank"
              className="w-full h-[48px] rounded-2xl bg-orange-50 border border-orange-200 hover:bg-orange-100 flex items-center justify-center gap-2 text-orange-600 font-extrabold text-[13.5px] active:scale-98 transition-all"
            >
              <Landmark className="w-4 h-4" />
              <span>
                {banks.length === 0 ? "+ Add Bank Account" : "Manage Bank Accounts"}
              </span>
            </Link>
          </div>

          {/* Withdrawal Amount (₹) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[13px] font-extrabold text-slate-800">
                Withdrawal Amount (₹)
              </label>
              <span className="px-2.5 py-0.5 rounded-lg bg-orange-50 border border-orange-200/70 text-[11px] font-extrabold text-orange-600">
                Min: ₹{minRequiredWithdrawal.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="relative flex items-center h-[52px] rounded-2xl bg-slate-50 border border-slate-200 px-4 focus-within:bg-white focus-within:border-orange-500 focus-within:ring-4 focus-within:ring-orange-500/10 transition-all">
              <span className="text-[18px] font-black text-orange-500 mr-2">₹</span>
              <input
                type="number"
                min={minRequiredWithdrawal}
                value={withdrawalAmount}
                onChange={(e) => setWithdrawalAmount(e.target.value)}
                placeholder={`Min ₹${minRequiredWithdrawal.toLocaleString("en-IN")}`}
                className="w-full bg-transparent text-[15.5px] font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none"
              />
            </div>
          </div>

          {/* Important Notice Card */}
          <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-orange-700 font-extrabold text-[12.5px]">
              <AlertTriangle className="w-4 h-4 text-orange-500" />
              <span>Important Notice</span>
            </div>

            <ol className="text-[12px] text-slate-600 font-medium leading-relaxed space-y-1.5 list-none">
              <li>
                1. Minimum withdrawal amount is ₹
                {minRequiredWithdrawal.toLocaleString("en-IN")}.
              </li>
              <li>2. Your withdrawal enters the P2P Match Queue immediately.</li>
              <li>3. Matched funds are sent directly to your linked Bank / UPI.</li>
              <li>4. Withdrawals are processed 24/7 with zero fee.</li>
            </ol>
          </div>

          {/* SUBMIT CTA */}
          <motion.button
            type="button"
            disabled={isSubmitting}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSubmit}
            className="w-full h-[52px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white font-extrabold text-[14.5px] tracking-wide shadow-[0_10px_24px_rgba(249,115,22,0.32)] active:brightness-95 transition-all flex items-center justify-center disabled:opacity-70"
          >
            {isSubmitting ? "Submitting..." : "Submit Withdrawal Request"}
          </motion.button>
        </div>
      </div>

      <BottomNav activeTab="my" onOpenBank={() => router.push("/bank")} />
    </div>
  );
}
