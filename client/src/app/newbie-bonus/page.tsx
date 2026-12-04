"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Lock,
  Headphones,
  Bot,
  CheckCircle2,
  Coins,
  Clock,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppSelector } from "@/redux/hooks";
import {
  useClaimNewbieBonusMutation,
  useGetNewbieBonusQuery,
} from "@/redux/api/bonusApi";
import { extractErrorMessage } from "@/services/api";

export default function NewbieBonusPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const { data: bonusRes } = useGetNewbieBonusQuery(undefined, {
    skip: !isAuthenticated,
  });
  const [claimNewbie, { isLoading: isClaiming }] =
    useClaimNewbieBonusMutation();

  const statusData = bonusRes?.data;
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const baseSeconds = statusData?.secondsLeft ?? 14 * 3600 + 27 * 60 + 23;
  const secondsLeft = Math.max(0, baseSeconds - elapsedSeconds);

  const formatCountdown = (totalSec: number) => {
    const hours = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hours.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const hasClaimedCumulative = Boolean(
    statusData?.hasClaimed ?? user?.newbieBonusClaimed
  );
  const eventRecharge = statusData?.eventRecharge ?? 0;
  const claimableReward = statusData?.claimableReward ?? (hasClaimedCumulative ? 0 : 60);
  const completedTasks = statusData?.completedTasksCount ?? 3;
  const totalTasks = statusData?.totalTasksCount ?? 3;

  const handleGetCumulative = async () => {
    if (hasClaimedCumulative) {
      showToast("Reward already claimed!");
      return;
    }

    try {
      const response = await claimNewbie().unwrap();
      showToast(response.message || "🎉 Cumulative promo reward ₹60 claimed!");
    } catch (err) {
      showToast(extractErrorMessage(err, "Unable to claim reward"));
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
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-30">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-600 flex items-center justify-center active:scale-95 transition-all"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[18px] font-extrabold text-slate-900 tracking-tight">
          Newbie Bonus
        </h1>
      </div>

      {/* Main Content Area */}
      <div className="px-4 pt-4 space-y-4">
        {/* 1. Orange Gradient Welcome Bonus Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#ea580c] p-5 text-white shadow-[0_14px_34px_rgba(249,115,22,0.28)] relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/15 pointer-events-none" />
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
            <Sparkles className="w-3 h-3" />
            <span>Time-Limited Event</span>
          </div>
          <h2 className="text-[22px] font-black tracking-tight mt-2">
            Welcome Starter Bonus
          </h2>

          <div className="mt-4 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-orange-50 text-xs font-bold">
              <Clock className="w-4 h-4" />
              <span>Ends In</span>
            </div>
            <span className="text-[24px] font-black tracking-wider font-mono">
              {formatCountdown(secondsLeft)}
            </span>
          </div>
        </div>

        {/* 2. Side-by-Side Stat Cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-3xl bg-white border border-slate-100 p-4 shadow-[0_6px_20px_rgba(15,23,42,0.04)]">
            <span className="text-[12px] font-bold text-slate-400">Event Recharge</span>
            <div className="text-[24px] font-black text-slate-900 mt-1">
              ₹{eventRecharge.toLocaleString("en-IN")}
            </div>
          </div>

          <div className="rounded-3xl bg-orange-50/70 border border-orange-200/70 p-4 shadow-[0_6px_20px_rgba(249,115,22,0.06)]">
            <span className="text-[12px] font-bold text-orange-600">Claimable Reward</span>
            <div className="text-[24px] font-black text-orange-600 mt-1">
              ₹{claimableReward}
            </div>
          </div>
        </div>

        {/* 3. Cumulative Rewards */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-extrabold text-slate-900 uppercase tracking-wide">
              Cumulative Promotion Reward
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 text-[12px] font-extrabold">
              {completedTasks} / {totalTasks} Done
            </span>
          </div>

          <div className="flex items-center gap-3 mt-4">
            <div className="flex-1 h-3 rounded-full bg-orange-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#ff6b00] to-[#ea580c]"
                style={{
                  width: `${Math.min(100, (completedTasks / totalTasks) * 100)}%`,
                }}
              />
            </div>

            <motion.button
              type="button"
              disabled={isClaiming}
              whileTap={{ scale: 0.94 }}
              onClick={handleGetCumulative}
              className="h-[40px] px-6 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-[13.5px] font-extrabold shadow-[0_6px_16px_rgba(249,115,22,0.3)] active:brightness-95 transition-all disabled:opacity-70"
            >
              {isClaiming
                ? "Claiming..."
                : hasClaimedCumulative
                ? "Claimed"
                : "Claim"}
            </motion.button>
          </div>
        </div>

        {/* 4. Newbies Basic Tasks */}
        <div className="pt-1">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-[13px] font-extrabold text-slate-800 uppercase tracking-wider">
              Starter Tasks
            </span>
            <div className="flex items-center gap-2 text-[12px] font-bold">
              <span className="text-slate-500">Total: ₹60</span>
              <span className="text-emerald-600">
                Rewarded: ₹{hasClaimedCumulative ? 60 : 0}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {[
              { icon: Lock, title: "SET PIN", desc: "Set your transaction PIN" },
              { icon: Headphones, title: "ADD SUPPORT", desc: "Add customer service contact" },
              { icon: Bot, title: "JOIN BOT", desc: "Join official Telegram Bot" },
            ].map((task) => {
              const Icon = task.icon;
              return (
                <div
                  key={task.title}
                  className="rounded-3xl bg-white border border-slate-100 p-4 flex items-center justify-between shadow-[0_4px_18px_rgba(15,23,42,0.03)]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14px] font-extrabold text-slate-900">
                          {task.title}
                        </span>
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      </div>
                      <span className="text-[12px] text-slate-500 mt-0.5">
                        {task.desc}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1 text-[13px] font-black text-orange-600">
                      <Coins className="w-3.5 h-3.5" />
                      <span>+₹20</span>
                    </div>
                    <span className="text-[11.5px] font-bold text-emerald-600 mt-0.5">
                      Completed
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
