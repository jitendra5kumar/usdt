"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Info, CalendarCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppSelector } from "@/redux/hooks";
import {
  useClaimDailyBonusMutation,
  useGetDailyBonusQuery,
} from "@/redux/api/bonusApi";
import { extractErrorMessage } from "@/services/api";

const DEFAULT_INR_TIERS = [
  { target: 8, current: 0, reward: 7, progressPercent: 0, claimed: false },
  { target: 12, current: 0, reward: 17, progressPercent: 0, claimed: false },
  { target: 18, current: 0, reward: 27, progressPercent: 0, claimed: false },
];

const DEFAULT_USDT_TIERS = [
  { target: 300, current: 0, reward: 1, progressPercent: 0, claimed: false },
  { target: 500, current: 0, reward: 2, progressPercent: 0, claimed: false },
  { target: 800, current: 0, reward: 3, progressPercent: 0, claimed: false },
];

export default function DailyBonusPage() {
  const router = useRouter();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { data: dailyRes } = useGetDailyBonusQuery(undefined, {
    skip: !isAuthenticated,
  });
  const [claimDaily, { isLoading: isClaiming }] = useClaimDailyBonusMutation();

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const daily = dailyRes?.data;
  const inrDepositOrders = daily?.inr?.depositOrders ?? 0;
  const inrExpectedReward = daily?.inr?.expectedReward ?? 0;
  const inrTiers = daily?.inr?.tiers ?? DEFAULT_INR_TIERS;

  const usdtDailyRecharge = daily?.usdt?.dailyRecharge ?? 0;
  const usdtExpectedReward = daily?.usdt?.expectedReward ?? 0;
  const usdtTiers = daily?.usdt?.tiers ?? DEFAULT_USDT_TIERS;

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleClaimInr = async () => {
    try {
      const response = await claimDaily({ currency: "INR" }).unwrap();
      showToast(response.message || "INR Daily Bonus claimed!");
    } catch (err) {
      showToast(
        extractErrorMessage(
          err,
          "No claimable INR daily rewards right now. Complete orders to unlock!"
        )
      );
    }
  };

  const handleClaimUsdt = async () => {
    try {
      const response = await claimDaily({ currency: "USDT" }).unwrap();
      showToast(response.message || "USDT Daily Bonus claimed!");
    } catch (err) {
      showToast(
        extractErrorMessage(
          err,
          "No claimable USDT daily rewards right now. Recharge to unlock!"
        )
      );
    }
  };

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 select-none font-sans overflow-x-hidden pb-12">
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
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-600 flex items-center justify-center active:scale-95 transition-all"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[18px] font-extrabold text-slate-900 tracking-tight">
            Daily Bonus
          </h1>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-orange-50 text-orange-600 text-[11px] font-bold">
          <CalendarCheck className="w-3.5 h-3.5" />
          <span>Resets {daily?.resetTimeIst || "03:20"}</span>
        </span>
      </div>

      {/* Main Content Area */}
      <div className="px-4 pt-4 space-y-4">
        {/* 1. INR DAILY BONUS Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500 flex items-center justify-center text-white font-black text-[16px] shadow-xs">
              ₹
            </div>
            <div>
              <h2 className="text-[16.5px] font-extrabold text-slate-900 leading-tight">
                INR Daily Bonus
              </h2>
              <p className="text-[11.5px] text-slate-500 font-medium">
                Complete daily INR buy orders to earn extra cash
              </p>
            </div>
          </div>

          {/* Stats Inset Grid */}
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 text-left">
              <span className="text-[11.5px] font-bold text-slate-400">Deposit Orders</span>
              <div className="text-[24px] font-black text-slate-900 mt-0.5">
                {inrDepositOrders}
              </div>
            </div>

            <div className="rounded-2xl bg-orange-50/70 border border-orange-200/70 p-3.5 text-left">
              <span className="text-[11.5px] font-bold text-orange-600">Expected Reward</span>
              <div className="text-[24px] font-black text-orange-600 mt-0.5">
                ₹{inrExpectedReward}
              </div>
            </div>
          </div>

          {/* Tier Rows */}
          <div className="mt-5 space-y-3">
            {inrTiers.map((tier) => (
              <div key={tier.target}>
                <div className="flex justify-between text-[12.5px] font-bold">
                  <span className="text-slate-600">
                    {tier.target} orders ({tier.current}/{tier.target})
                  </span>
                  <span className="text-orange-600 font-black">
                    {tier.claimed ? "Claimed" : `+₹${tier.reward}`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-orange-500 transition-all duration-300"
                    style={{ width: `${tier.progressPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-5">
            <motion.button
              type="button"
              disabled={isClaiming}
              whileTap={{ scale: 0.98 }}
              whileHover={{ scale: 1.01 }}
              onClick={handleClaimInr}
              className="w-full h-[48px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white font-extrabold text-[14.5px] tracking-wide shadow-[0_8px_20px_rgba(249,115,22,0.3)] active:brightness-95 transition-all flex items-center justify-center disabled:opacity-70"
            >
              Claim INR Bonus
            </motion.button>
          </div>

          <div className="mt-3.5 rounded-2xl bg-slate-50 border border-slate-100 p-3 flex items-start gap-2">
            <Info className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
            <p className="text-[11.5px] text-slate-500 font-medium leading-relaxed">
              Rewards calculated daily at 03:20 IST. No turnover required.
            </p>
          </div>
        </div>

        {/* 2. USDT DAILY BONUS Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-white font-black text-[16px] shadow-xs">
              ₮
            </div>
            <div>
              <h2 className="text-[16.5px] font-extrabold text-slate-900 leading-tight">
                USDT Daily Bonus
              </h2>
              <p className="text-[11.5px] text-slate-500 font-medium">
                Cumulative daily TRC-20 recharge milestones
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 text-left">
              <span className="text-[11.5px] font-bold text-slate-400">Daily Recharge</span>
              <div className="text-[22px] font-black text-slate-900 mt-0.5">
                {usdtDailyRecharge} USDT
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-3.5 text-left">
              <span className="text-[11.5px] font-bold text-emerald-700">Expected Reward</span>
              <div className="text-[22px] font-black text-emerald-600 mt-0.5">
                {usdtExpectedReward} USDT
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {usdtTiers.map((tier) => (
              <div key={tier.target}>
                <div className="flex justify-between text-[12.5px] font-bold">
                  <span className="text-slate-600">
                    {tier.target} U ({tier.current}/{tier.target})
                  </span>
                  <span className="text-emerald-600 font-black">
                    {tier.claimed ? "Claimed" : `+${tier.reward} USDT`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${tier.progressPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-5">
            <motion.button
              type="button"
              disabled={isClaiming}
              whileTap={{ scale: 0.98 }}
              whileHover={{ scale: 1.01 }}
              onClick={handleClaimUsdt}
              className="w-full h-[48px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white font-extrabold text-[14.5px] tracking-wide shadow-[0_8px_20px_rgba(249,115,22,0.3)] active:brightness-95 transition-all flex items-center justify-center disabled:opacity-70"
            >
              Claim USDT Bonus
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
}
