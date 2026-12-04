"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Headphones,
  Bell,
  ArrowRight,
  Flame,
  Sparkles,
  CheckCircle2,
  TrendingUp,
  ChevronRight,
  Gift,
  UserPlus,
  CalendarCheck,
  Briefcase,
  BookOpen,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import NewbieBonusModal from "@/components/NewbieBonusModal";
import InviteFriendsModal from "@/components/InviteFriendsModal";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setActiveBuyCurrency } from "@/redux/slices/uiSlice";
import { useGetMarketOverviewQuery } from "@/redux/api/orderApi";
import { useGetArticlesQuery, useGetMessagesQuery } from "@/redux/api/contentApi";
import { useClaimNewbieBonusMutation } from "@/redux/api/bonusApi";
import { extractErrorMessage } from "@/services/api";

export default function HomePage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState<"home" | "buy" | "bank" | "team" | "my">("home");
  const [isBonusModalOpen, setIsBonusModalOpen] = useState(false);
  const [isInviteFriendsModalOpen, setIsInviteFriendsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const { data: marketRes } = useGetMarketOverviewQuery();
  const { data: messagesRes } = useGetMessagesQuery({ page: 1, limit: 5 });
  const { data: articlesRes } = useGetArticlesQuery();
  const [claimNewbieBonus] = useClaimNewbieBonusMutation();

  const market = marketRes?.data;
  const hasMessages = (messagesRes?.data?.length ?? 1) > 0;
  const featuredArticle = articlesRes?.data?.[0];

  const displayName = user?.username || "WX8261387";
  const avatarText = displayName.slice(0, 2).toUpperCase();
  const bonusClaimed = Boolean(user?.newbieBonusClaimed);

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleClaimBonus = async () => {
    if (!isAuthenticated) {
      setIsBonusModalOpen(false);
      router.push("/signin");
      return;
    }

    try {
      const response = await claimNewbieBonus().unwrap();
      setIsBonusModalOpen(false);
      showToast(response.message || "🎉 ₹60 Newbie Bonus claimed successfully!");
    } catch (err) {
      setIsBonusModalOpen(false);
      showToast(extractErrorMessage(err, "Unable to claim bonus"));
    }
  };

  const navigateToBuy = (currency: "INR" | "USDT") => {
    dispatch(setActiveBuyCurrency(currency));
    router.push("/buy");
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
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border border-orange-200 bg-white text-slate-800 text-sm font-semibold w-[90%] max-w-[390px]"
          >
            <CheckCircle2 className="w-5 h-5 text-orange-500 shrink-0" />
            <span className="flex-1">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Newbie Bonus Popup Modal */}
      <NewbieBonusModal
        isOpen={isBonusModalOpen}
        onClose={() => setIsBonusModalOpen(false)}
        onClaim={handleClaimBonus}
      />

      {/* Invite Friends Modal */}
      <InviteFriendsModal
        isOpen={isInviteFriendsModalOpen}
        onClose={() => setIsInviteFriendsModalOpen(false)}
        onCopy={(text, label) => {
          navigator.clipboard?.writeText(text);
          showToast(`${label} copied!`);
        }}
      />

      {/* Top Clean White Header */}
      <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-100 px-4 py-3.5 flex items-center justify-between">
        {/* User Profile */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#ff7a18] to-[#ea580c] p-[2px] shadow-sm">
            <div className="w-full h-full rounded-[14px] bg-orange-50 flex items-center justify-center font-black text-orange-600 text-[15px]">
              {avatarText}
            </div>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-[11.5px] text-slate-500 font-medium">
                {isAuthenticated ? "Welcome back" : "Guest Preview"}
              </span>
              {(user?.isVip ?? true) && (
                <span className="px-1.5 py-0.2 rounded-md bg-orange-100 text-orange-700 text-[9.5px] font-extrabold uppercase">
                  VIP
                </span>
              )}
            </div>
            <span className="text-[16px] font-extrabold text-slate-900 tracking-tight leading-snug">
              {displayName}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => showToast("Connecting to live VIP customer support...")}
            className="w-10 h-10 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-600 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 active:scale-95 transition-all"
            aria-label="Customer Support"
          >
            <Headphones className="w-4.5 h-4.5" />
          </button>
          <button
            type="button"
            onClick={() => router.push("/messages")}
            className="w-10 h-10 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-600 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 active:scale-95 transition-all relative"
            aria-label="Notifications"
          >
            <Bell className="w-4.5 h-4.5" />
            {hasMessages && (
              <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-orange-500 ring-2 ring-white" />
            )}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="px-4 pt-4 space-y-4">
        {/* Vibrant Orange Hero Banner */}
        <div className="relative w-full rounded-3xl bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#c2410c] p-5 text-white overflow-hidden shadow-[0_14px_34px_rgba(249,115,22,0.28)]">
          {/* Decorative Circles */}
          <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/15 pointer-events-none" />
          <div className="absolute right-4 -bottom-10 w-28 h-28 rounded-full bg-amber-300/20 pointer-events-none" />

          <div className="relative z-10 max-w-[255px]">
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm text-white text-[10.5px] font-extrabold tracking-wider uppercase">
              <Sparkles className="w-3 h-3" />
              <span>{market?.usdt?.profitPercent ?? 20}% Daily Reward</span>
            </div>

            <h2 className="text-[20px] font-black tracking-tight leading-snug mt-2.5">
              Smart Rupee & USDT Exchange
            </h2>

            <p className="text-[12.5px] text-orange-100 mt-1 leading-relaxed">
              Instant P2P settlement with zero hidden fees & high daily returns.
            </p>

            <button
              type="button"
              onClick={() => navigateToBuy("INR")}
              className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-orange-600 text-[12.5px] font-extrabold shadow-sm hover:bg-orange-50 active:scale-95 transition-all group"
            >
              <span>Start Trading</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Right Floating Badge */}
          <div className="absolute right-4 top-5 w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex flex-col items-center justify-center text-white shadow-inner">
            <TrendingUp className="w-6 h-6 text-amber-200" />
            <span className="text-[10px] font-extrabold mt-0.5">
              +{market?.usdt?.profitPercent ?? 20}%
            </span>
          </div>
        </div>

        {/* 4 Quick Actions Grid */}
        <div className="grid grid-cols-4 gap-2.5">
          {/* Action 1: Newbies Activity */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => router.push("/newbie-bonus")}
            className="flex flex-col items-center justify-center rounded-2xl bg-white border border-slate-100 p-3 shadow-[0_4px_16px_rgba(15,23,42,0.04)] hover:border-orange-200 transition-all relative"
          >
            <div className="w-11 h-11 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mb-1.5 relative">
              <Gift className="w-5.5 h-5.5" />
              {!bonusClaimed && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-orange-500 ring-2 ring-white" />
              )}
            </div>
            <span className="text-[11px] font-bold text-slate-700 text-center leading-tight">
              Newbies<br />Bonus
            </span>
          </motion.button>

          {/* Action 2: Invitation Rewards */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              if (!isAuthenticated) {
                router.push("/signin");
                return;
              }
              setIsInviteFriendsModalOpen(true);
            }}
            className="flex flex-col items-center justify-center rounded-2xl bg-white border border-slate-100 p-3 shadow-[0_4px_16px_rgba(15,23,42,0.04)] hover:border-orange-200 transition-all"
          >
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-1.5">
              <UserPlus className="w-5.5 h-5.5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700 text-center leading-tight">
              Invite<br />Rewards
            </span>
          </motion.button>

          {/* Action 3: Daily Bonus */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => router.push("/daily-bonus")}
            className="flex flex-col items-center justify-center rounded-2xl bg-white border border-slate-100 p-3 shadow-[0_4px_16px_rgba(15,23,42,0.04)] hover:border-orange-200 transition-all"
          >
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-1.5">
              <CalendarCheck className="w-5.5 h-5.5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700 text-center leading-tight">
              Daily<br />Bonus
            </span>
          </motion.button>

          {/* Action 4: Join Agent */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => router.push("/team")}
            className="flex flex-col items-center justify-center rounded-2xl bg-white border border-slate-100 p-3 shadow-[0_4px_16px_rgba(15,23,42,0.04)] hover:border-orange-200 transition-all"
          >
            <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mb-1.5">
              <Briefcase className="w-5.5 h-5.5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700 text-center leading-tight">
              Join<br />Agent
            </span>
          </motion.button>
        </div>

        {/* Section: Buy Rupee Card */}
        <div
          onClick={() => navigateToBuy("INR")}
          className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] hover:border-orange-200 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-500 text-white font-black text-[15px] flex items-center justify-center shadow-sm">
                ₹
              </div>
              <div>
                <h3 className="text-[17.5px] font-extrabold text-slate-900 tracking-tight leading-none">
                  Buy Rupee
                </h3>
                <span className="text-[11.5px] text-slate-500 font-medium">
                  Instant Bank & UPI P2P
                </span>
              </div>
            </div>
            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-50 border border-orange-200/70 text-orange-600 text-[11px] font-extrabold">
              <Flame className="w-3.5 h-3.5 fill-orange-500 text-orange-500" />
              <span>Hot</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 mt-4 pt-4 border-t border-slate-100">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                REWARD RATE
              </span>
              <span className="text-[26px] font-black text-orange-600 tracking-tight leading-tight mt-0.5">
                {market?.inr?.rewardRateRange || "3.5%~10%"}
              </span>
            </div>

            <div className="flex-1 max-w-[190px] rounded-2xl bg-orange-50/70 border border-orange-100 p-3 text-left">
              <div className="flex items-center justify-between text-[11.5px] text-slate-600 font-medium">
                <span>Pay</span>
                <span className="font-extrabold text-slate-900">
                  ₹{(market?.inr?.samplePay ?? 10000).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center justify-between text-[12px] font-bold text-orange-600 mt-1 pt-1 border-t border-orange-200/60">
                <span>Receive</span>
                <span className="font-black text-[14px]">
                  ₹{(market?.inr?.sampleReceive ?? 11000).toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section: Buy USDT Card */}
        <div
          onClick={() => navigateToBuy("USDT")}
          className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] hover:border-orange-200 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white font-black text-[15px] flex items-center justify-center shadow-sm">
                ₮
              </div>
              <div>
                <h3 className="text-[17.5px] font-extrabold text-slate-900 tracking-tight leading-none">
                  Buy USDT
                </h3>
                <p className="text-[12px] font-bold text-orange-600 mt-0.5">
                  {market?.usdt?.profitPercent ?? 20}% profit per order
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-700 text-[11px] font-extrabold">
              <Sparkles className="w-3 h-3" />
              <span>Popular</span>
            </div>
          </div>

          {/* Live Price Comparison Columns */}
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3 flex flex-col">
              <span className="text-[10.5px] font-bold text-slate-400 tracking-wider uppercase">
                BINANCE PRICE (RS)
              </span>
              <span className="text-[24px] font-black text-slate-800 leading-tight mt-1">
                ₹{market?.usdt?.binancePriceInr ?? 100}
              </span>
            </div>

            <div className="rounded-2xl bg-orange-50/70 border border-orange-200/70 p-3 flex flex-col">
              <span className="text-[10.5px] font-bold text-orange-600 tracking-wider uppercase">
                PLATFORM PRICE (RS)
              </span>
              <span className="text-[24px] font-black text-orange-600 leading-tight mt-1">
                ₹{market?.usdt?.platformPriceInr ?? 120}
              </span>
            </div>
          </div>
        </div>

        {/* Section: Learn & Earn Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <Link
            href="/learn-and-earn"
            className="flex items-center justify-between text-slate-900 hover:text-orange-600 transition-colors group"
          >
            <div className="flex items-center gap-2">
              <BookOpen className="w-4.5 h-4.5 text-orange-500" />
              <h3 className="text-[14.5px] font-extrabold uppercase tracking-wider">
                Learn & Earn
              </h3>
            </div>
            <span className="text-[12px] font-bold text-orange-600 flex items-center gap-0.5">
              View All
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>

          <Link
            href="/learn-and-earn"
            className="mt-3.5 block rounded-2xl bg-slate-50 hover:bg-orange-50/50 border border-slate-200/70 hover:border-orange-200 p-3.5 transition-all group"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#ff7a18] to-[#ea580c] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Briefcase className="w-5.5 h-5.5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[14px] font-extrabold text-slate-900 leading-snug group-hover:text-orange-600 transition-colors">
                    {featuredArticle?.title || "Limited-time agent recruitment"}
                  </span>
                  <span className="text-[12px] text-slate-500 font-medium mt-0.5 leading-snug truncate">
                    {featuredArticle?.description || "Earn up to 3-level commission"}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4.5 h-4.5 text-slate-400 group-hover:text-orange-500 group-hover:translate-x-0.5 transition-all shrink-0" />
            </div>
          </Link>
        </div>

        {/* Quick Links Footer */}
        <div className="flex items-center justify-between px-2 pt-1 pb-2 text-xs text-slate-500 font-semibold">
          <Link
            href="/signin?switch=1"
            className="hover:text-orange-600 transition-colors"
          >
            Switch Account →
          </Link>
          <button
            type="button"
            onClick={() => setIsBonusModalOpen(true)}
            className="text-orange-600 font-bold hover:underline"
          >
            Preview Bonus Popup
          </button>
        </div>
      </div>

      {/* Persistent Mobile Bottom Navigation Bar */}
      <BottomNav
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        onOpenBank={() => {}}
      />
    </div>
  );
}
