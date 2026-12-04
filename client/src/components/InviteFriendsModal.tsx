"use client";

import React, { useState } from "react";
import { X, Send, MessageCircle, Copy, Check, Share2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppSelector } from "@/redux/hooks";
import { useGetTeamDashboardQuery } from "@/redux/api/teamApi";

interface InviteFriendsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCopy: (text: string, label: string) => void;
}

type CopyTarget = "link" | "code" | "telegram" | "whatsapp" | "facebook";

export default function InviteFriendsModal({
  isOpen,
  onClose,
  onCopy,
}: InviteFriendsModalProps) {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const { data: teamRes } = useGetTeamDashboardQuery(undefined, {
    skip: !isAuthenticated || !isOpen,
  });

  const [copiedKey, setCopiedKey] = useState<CopyTarget | null>(null);

  const dashboard = teamRes?.data;
  const uid = dashboard?.uid || user?.uid || "WX8261387";
  const promoCode = dashboard?.inviteCode || user?.inviteCode || "tp3340vnxr";
  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const shareLink = `${origin}/signup?ref=${promoCode}`;

  const totalEarned = (dashboard?.totalCommission ?? user?.totalCommission ?? 0).toFixed(2);
  const yesterdayEarned = (dashboard?.yesterdayCommission ?? 0).toFixed(2);
  const todayEarned = (dashboard?.todayCommission ?? 0).toFixed(2);

  const handleCopyAction = (
    target: CopyTarget,
    text: string,
    label: string
  ) => {
    setCopiedKey(target);
    onCopy(text, label);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === target ? null : prev));
    }, 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 320 }}
            className="relative z-10 w-full max-w-[355px] rounded-3xl bg-white border border-slate-100 shadow-[0_24px_60px_rgba(15,23,42,0.18)] overflow-hidden"
          >
            {/* Top Orange Banner Header */}
            <div className="relative bg-gradient-to-br from-[#ff6b00] via-[#f97316] to-[#ea580c] px-6 pt-6 pb-5 text-white overflow-hidden">
              <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/15 blur-xl pointer-events-none" />
              <button
                type="button"
                onClick={onClose}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <Share2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-[20px] font-extrabold tracking-tight leading-tight">
                    Invite & Earn
                  </h2>
                  <p className="text-[12px] text-orange-100 font-medium mt-0.5">
                    UID: {uid} • 3-Tier Rewards
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5">
              {/* 3 Stats Boxes */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-orange-50/70 border border-orange-100 p-2.5 text-center">
                  <span className="text-[11px] font-semibold text-slate-500">Total</span>
                  <p className="text-[14px] font-extrabold text-orange-600 mt-0.5">
                    ₹{totalEarned}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-2.5 text-center">
                  <span className="text-[11px] font-semibold text-slate-500">Yesterday</span>
                  <p className="text-[14px] font-extrabold text-slate-800 mt-0.5">
                    ₹{yesterdayEarned}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-2.5 text-center">
                  <span className="text-[11px] font-semibold text-slate-500">Today</span>
                  <p className="text-[14px] font-extrabold text-slate-800 mt-0.5">
                    ₹{todayEarned}
                  </p>
                </div>
              </div>

              {/* Share Link */}
              <div className="mt-4 text-left">
                <label className="text-[12px] font-bold text-slate-600">
                  Referral Link
                </label>
                <div className="mt-1.5 h-[46px] rounded-2xl bg-slate-50 border border-slate-200 pl-3.5 pr-2 flex items-center justify-between">
                  <span className="text-[12px] text-slate-600 font-medium truncate pr-2">
                    {shareLink}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyAction("link", shareLink, "Share link")
                    }
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold tracking-wide shrink-0 flex items-center gap-1 transition-all ${
                      copiedKey === "link"
                        ? "bg-emerald-500 text-white"
                        : "bg-orange-500 hover:bg-orange-600 text-white"
                    }`}
                  >
                    {copiedKey === "link" ? (
                      <>
                        <Check className="w-3 h-3 stroke-[2.8]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Promo Code */}
              <div className="mt-3 text-left">
                <label className="text-[12px] font-bold text-slate-600">
                  Invite Code
                </label>
                <div className="mt-1.5 h-[46px] rounded-2xl bg-slate-50 border border-slate-200 pl-3.5 pr-2 flex items-center justify-between">
                  <span className="text-[14px] text-slate-900 font-mono font-extrabold tracking-wide">
                    {promoCode}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyAction("code", promoCode, "Promo code")
                    }
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold tracking-wide shrink-0 flex items-center gap-1 transition-all ${
                      copiedKey === "code"
                        ? "bg-emerald-500 text-white"
                        : "bg-orange-100 hover:bg-orange-200 text-orange-700"
                    }`}
                  >
                    {copiedKey === "code" ? (
                      <>
                        <Check className="w-3 h-3 stroke-[2.8]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Social Sharing Icons */}
              <div className="flex items-center justify-center gap-6 mt-5 pt-1">
                {/* Telegram */}
                <button
                  type="button"
                  onClick={() =>
                    handleCopyAction("telegram", shareLink, "Telegram invite")
                  }
                  className="flex flex-col items-center gap-1.5 group active:scale-95 transition-transform"
                >
                  <div
                    className={`w-11 h-11 rounded-2xl border flex items-center justify-center shadow-sm transition-colors ${
                      copiedKey === "telegram"
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "bg-sky-50 border-sky-200 text-sky-600 group-hover:bg-sky-500 group-hover:text-white"
                    }`}
                  >
                    {copiedKey === "telegram" ? (
                      <Check className="w-4.5 h-4.5 stroke-[2.8]" />
                    ) : (
                      <Send className="w-4.5 h-4.5 ml-0.5" />
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      copiedKey === "telegram"
                        ? "text-emerald-600 font-bold"
                        : "text-slate-600"
                    }`}
                  >
                    {copiedKey === "telegram" ? "Copied!" : "Telegram"}
                  </span>
                </button>

                {/* WhatsApp */}
                <button
                  type="button"
                  onClick={() =>
                    handleCopyAction("whatsapp", shareLink, "WhatsApp invite")
                  }
                  className="flex flex-col items-center gap-1.5 group active:scale-95 transition-transform"
                >
                  <div
                    className={`w-11 h-11 rounded-2xl border flex items-center justify-center shadow-sm transition-colors ${
                      copiedKey === "whatsapp"
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "bg-emerald-50 border-emerald-200 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white"
                    }`}
                  >
                    {copiedKey === "whatsapp" ? (
                      <Check className="w-4.5 h-4.5 stroke-[2.8]" />
                    ) : (
                      <MessageCircle className="w-4.5 h-4.5" />
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      copiedKey === "whatsapp"
                        ? "text-emerald-600 font-bold"
                        : "text-slate-600"
                    }`}
                  >
                    {copiedKey === "whatsapp" ? "Copied!" : "WhatsApp"}
                  </span>
                </button>

                {/* Facebook */}
                <button
                  type="button"
                  onClick={() =>
                    handleCopyAction("facebook", shareLink, "Facebook invite")
                  }
                  className="flex flex-col items-center gap-1.5 group active:scale-95 transition-transform"
                >
                  <div
                    className={`w-11 h-11 rounded-2xl border flex items-center justify-center shadow-sm transition-colors ${
                      copiedKey === "facebook"
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "bg-blue-50 border-blue-200 text-blue-600 group-hover:bg-blue-600 group-hover:text-white"
                    }`}
                  >
                    {copiedKey === "facebook" ? (
                      <Check className="w-4.5 h-4.5 stroke-[2.8]" />
                    ) : (
                      <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 fill-current">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      copiedKey === "facebook"
                        ? "text-emerald-600 font-bold"
                        : "text-slate-600"
                    }`}
                  >
                    {copiedKey === "facebook" ? "Copied!" : "Facebook"}
                  </span>
                </button>
              </div>

              {/* Done Button */}
              <div className="pt-5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  whileHover={{ scale: 1.01 }}
                  onClick={onClose}
                  className="w-full h-[48px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white font-bold text-[14px] tracking-wide shadow-[0_8px_20px_rgba(249,115,22,0.3)] active:brightness-95 transition-all flex items-center justify-center"
                >
                  Done
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
