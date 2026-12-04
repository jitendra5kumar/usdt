"use client";

import React, { useState } from "react";
import {
  Headphones,
  UserPlus,
  Copy,
  Check,
  X,
  CheckCircle2,
  QrCode,
  Share2,
  Users,
  Award,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import { useAppSelector } from "@/redux/hooks";
import { useGetTeamDashboardQuery } from "@/redux/api/teamApi";

export default function TeamPage() {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const { data: teamRes, isLoading } = useGetTeamDashboardQuery(undefined, {
    skip: !isAuthenticated,
  });

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<"code" | "link" | null>(null);

  const dashboard = teamRes?.data;
  const uid = dashboard?.uid || user?.uid || "WX8261387";
  const inviteCode = dashboard?.inviteCode || user?.inviteCode || "tp3340vnxr";
  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const inviteLink = `${origin}/signup?ref=${inviteCode}`;

  const totalMembers = dashboard?.totalMembers ?? 0;
  const totalCommission = (dashboard?.totalCommission ?? 0).toFixed(2);
  const yesterdayCommission = (dashboard?.yesterdayCommission ?? 0).toFixed(2);
  const todayCommission = (dashboard?.todayCommission ?? 0).toFixed(2);

  const level1 = dashboard?.tiers?.level1 ?? { count: 0, commission: 0 };
  const level2 = dashboard?.tiers?.level2 ?? { count: 0, commission: 0 };
  const level3 = dashboard?.tiers?.level3 ?? { count: 0, commission: 0 };
  const sponsoredMembers = dashboard?.sponsoredMembers ?? [];

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const copyToClipboard = (
    text: string,
    label: string,
    field: "code" | "link"
  ) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(field);
    showToast(`${label} copied to clipboard!`);
    setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 2000);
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

      {/* Top Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-20">
        <div>
          <h1 className="text-[19px] font-extrabold text-slate-900 tracking-tight">
            Team & Commission
          </h1>
          <p className="text-[11.5px] text-slate-500 font-medium">
            3-Tier Network Rebate Dashboard
          </p>
        </div>
        <button
          type="button"
          onClick={() => showToast("Connecting to Commission Specialist Support...")}
          className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center hover:bg-orange-100 active:scale-95 transition-all"
          aria-label="Customer Support"
        >
          <Headphones className="w-4.5 h-4.5" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="px-4 pt-4 space-y-4">
        {/* 1. Orange Gradient Hero Commission Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#ea580c] p-5 text-white relative overflow-hidden shadow-[0_14px_34px_rgba(249,115,22,0.28)]">
          <div className="absolute -top-8 -right-8 w-36 h-36 rounded-full bg-white/15 pointer-events-none" />

          {/* Top Row: UID & Members Badge */}
          <div className="relative z-10 flex items-center justify-between">
            <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-[11.5px] font-bold">
              UID: {uid}
            </span>
            <div className="px-3 py-1 rounded-full bg-white text-orange-600 text-[11.5px] font-extrabold flex items-center gap-1 shadow-xs">
              <Users className="w-3.5 h-3.5" />
              <span>{totalMembers} Members</span>
            </div>
          </div>

          <div className="relative z-10 mt-4">
            <span className="text-[12px] text-orange-100 font-semibold uppercase tracking-wider">
              Total Commission Earnings
            </span>
            <div className="text-[36px] font-black tracking-tight leading-none mt-1">
              ₹{totalCommission}
            </div>
          </div>

          {/* Yesterday & Today Earnings */}
          <div className="relative z-10 grid grid-cols-2 gap-3 mt-5 pt-3.5 border-t border-white/20">
            <div>
              <span className="text-[11.5px] text-orange-100 font-medium">Yesterday</span>
              <p className="text-[17px] font-extrabold mt-0.5">₹{yesterdayCommission}</p>
            </div>
            <div>
              <span className="text-[11.5px] text-orange-100 font-medium">Today</span>
              <p className="text-[17px] font-extrabold mt-0.5">₹{todayCommission}</p>
            </div>
          </div>
        </div>

        {/* 2. My Team Multi-Tier Level Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <Award className="w-4.5 h-4.5 text-orange-500" />
              <h3 className="text-[16px] font-extrabold text-slate-900">
                Network Tiers
              </h3>
            </div>
            <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full">
              Up to 10% Rebate
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {/* Level 1 */}
            <div className="rounded-2xl bg-orange-50/70 border border-orange-200/70 p-3 text-center flex flex-col items-center justify-center">
              <span className="text-[11.5px] font-extrabold text-orange-700">Level 1</span>
              <span className="text-[17px] font-black text-orange-600 mt-1">
                ₹{level1.commission.toFixed(2)}
              </span>
              <span className="text-[11px] text-slate-500 font-medium mt-0.5">
                {level1.count} members
              </span>
            </div>

            {/* Level 2 */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3 text-center flex flex-col items-center justify-center">
              <span className="text-[11.5px] font-bold text-slate-600">Level 2</span>
              <span className="text-[17px] font-black text-slate-900 mt-1">
                ₹{level2.commission.toFixed(2)}
              </span>
              <span className="text-[11px] text-slate-500 font-medium mt-0.5">
                {level2.count} members
              </span>
            </div>

            {/* Level 3 */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3 text-center flex flex-col items-center justify-center">
              <span className="text-[11.5px] font-bold text-slate-600">Level 3</span>
              <span className="text-[17px] font-black text-slate-900 mt-1">
                ₹{level3.commission.toFixed(2)}
              </span>
              <span className="text-[11px] text-slate-500 font-medium mt-0.5">
                {level3.count} members
              </span>
            </div>
          </div>
        </div>

        {/* 3. Team Details Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <h3 className="text-[16px] font-extrabold text-slate-900 text-left">
            Sponsored Members
          </h3>

          {isLoading ? (
            <div className="py-8 text-center text-sm font-semibold text-slate-400">
              Loading network members...
            </div>
          ) : sponsoredMembers.length === 0 ? (
            <div className="py-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-[14px] font-bold text-slate-700">
                No members sponsored yet
              </p>
              <p className="text-[12px] text-slate-400 mt-0.5">
                Tap Invite below to share your link & earn rebates
              </p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {sponsoredMembers.map((member) => (
                <div
                  key={member.id}
                  className="py-3 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 font-black text-xs flex items-center justify-center">
                      {member.username.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13.5px] font-extrabold text-slate-900">
                          {member.username}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-600 text-[10px] font-extrabold">
                          Lv.{member.level}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-medium">
                        Joined {new Date(member.joinedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[13.5px] font-black text-emerald-600">
                      +₹{member.commissionContributed.toFixed(2)}
                    </span>
                    <p className="text-[10.5px] text-slate-400 font-semibold">
                      Rebate
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating Invite Pill Button */}
      <div className="fixed bottom-24 right-5 z-40">
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsInviteModalOpen(true)}
          className="h-[46px] px-5 rounded-full bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white font-extrabold text-[13.5px] flex items-center gap-2 shadow-[0_10px_25px_rgba(249,115,22,0.38)] active:brightness-95 transition-all"
        >
          <UserPlus className="w-4 h-4 stroke-[2.6]" />
          <span>Invite Friends</span>
        </motion.button>
      </div>

      {/* Invite & Referral Modal */}
      <AnimatePresence>
        {isInviteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsInviteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              className="relative z-10 w-full max-w-[345px] rounded-3xl bg-white border border-slate-100 p-6 text-center shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-[18px] font-extrabold text-slate-900">
                  Invite Friends & Earn
                </h3>
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-orange-50 hover:text-orange-600 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="w-28 h-28 mx-auto mt-4 p-2.5 rounded-2xl bg-orange-50 border border-orange-200/70 flex items-center justify-center">
                <QrCode className="w-22 h-22 text-slate-900" />
              </div>

              <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div className="text-left">
                  <span className="text-[10px] text-slate-400 uppercase font-bold">
                    Invite Code
                  </span>
                  <p className="text-[15px] font-black text-orange-600 font-mono tracking-wider">
                    {inviteCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(inviteCode, "Invitation code", "code")
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold active:scale-95 transition-all flex items-center gap-1 ${
                    copiedField === "code"
                      ? "bg-emerald-500 text-white"
                      : "bg-orange-500 hover:bg-orange-600 text-white"
                  }`}
                >
                  {copiedField === "code" ? (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div className="text-left truncate pr-2">
                  <span className="text-[10px] text-slate-400 uppercase font-bold">
                    Referral Link
                  </span>
                  <p className="text-[12px] font-medium text-slate-600 truncate">
                    {inviteLink}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(inviteLink, "Referral link", "link")
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold active:scale-95 transition-all flex items-center gap-1 shrink-0 ${
                    copiedField === "link"
                      ? "bg-emerald-500 text-white"
                      : "bg-orange-100 hover:bg-orange-200 text-orange-700"
                  }`}
                >
                  {copiedField === "link" ? (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 text-left space-y-1.5">
                <div className="flex justify-between">
                  <span>Level 1 Rebate:</span>
                  <span className="text-orange-600 font-extrabold">10% per order</span>
                </div>
                <div className="flex justify-between">
                  <span>Level 2 Rebate:</span>
                  <span className="text-slate-800 font-bold">5% per order</span>
                </div>
                <div className="flex justify-between">
                  <span>Level 3 Rebate:</span>
                  <span className="text-slate-800 font-bold">2% per order</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <BottomNav activeTab="team" onOpenBank={() => {}} />
    </div>
  );
}
