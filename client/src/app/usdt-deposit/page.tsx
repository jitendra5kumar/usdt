"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Wallet,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useBuyUsdtMutation,
  useGetMarketOverviewQuery,
} from "@/redux/api/orderApi";
import { extractErrorMessage } from "@/services/api";

const formatTimer = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

function UsdtDepositContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawAmount = parseFloat(searchParams.get("amount") || "0");
  const usdtAmount = Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 0;

  const { data: marketRes } = useGetMarketOverviewQuery();
  const [buyUsdt, { isLoading: isSubmitting }] = useBuyUsdtMutation();

  const market = marketRes?.data?.usdt;
  const baseRate = market?.binancePriceInr ?? 100;
  const bonusPerUsdt = market?.bonusPerUsdtInr ?? 20;
  const address = market?.trc20Address || "TX9vM7e8K2jP1q3aB4c5D6e7F8g9H0jK";
  const validityMinutes = market?.validityMinutes ?? 15;

  const inrValue = usdtAmount * baseRate;
  const bonus = usdtAmount * bonusPerUsdt;
  const totalReceive = inrValue + bonus;

  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<"address" | "amount" | null>(null);
  const [txHash, setTxHash] = useState("");
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Start countdown once market validity is known
  const totalSeconds = validityMinutes * 60;
  const remaining = secondsLeft ?? totalSeconds;
  const isExpired = remaining <= 0;

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        const current = prev ?? totalSeconds;
        return current > 0 ? current - 1 : 0;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [totalSeconds]);

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleCopy = (key: "address" | "amount", text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    showToast(`${label} copied!`);
    setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 2000);
  };

  const handlePaid = async () => {
    if (usdtAmount <= 0) {
      showToast("Invalid deposit amount", "error");
      return;
    }
    if (isExpired) {
      showToast("This deposit window has expired. Please start again.", "error");
      return;
    }
    try {
      const res = await buyUsdt({
        usdtAmount,
        utrOrTxHash: txHash.trim() || undefined,
      }).unwrap();
      showToast(res.message || "Payment proof submitted for review!");
      setTimeout(() => router.replace("/history?type=USDT"), 1200);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to submit USDT order"), "error");
    }
  };

  const progressPct = Math.max(0, Math.min(100, (remaining / totalSeconds) * 100));

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 pb-10 select-none font-sans overflow-x-hidden">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold w-[90%] max-w-[390px] ${
              toast.type === "success"
                ? "bg-white border-emerald-200 text-emerald-700"
                : "bg-white border-rose-200 text-rose-600"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
            )}
            <span className="flex-1">{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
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
          USDT Deposit
        </h1>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* Amount Hero Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#ea580c] p-5 text-white shadow-[0_14px_34px_rgba(249,115,22,0.28)] relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/15 pointer-events-none" />
          <div className="flex items-center gap-2 text-orange-100 text-[12px] font-bold uppercase tracking-wider">
            <Wallet className="w-4 h-4" />
            <span>Send Exactly</span>
          </div>
          <div className="flex items-end justify-between mt-1">
            <div className="text-[34px] font-black tracking-tight leading-none">
              {usdtAmount} <span className="text-[16px] font-extrabold">USDT</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy("amount", String(usdtAmount), "Amount")}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1 transition-all ${
                copiedKey === "amount"
                  ? "bg-emerald-500 text-white"
                  : "bg-white/20 hover:bg-white/30 text-white"
              }`}
            >
              {copiedKey === "amount" ? (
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
          <div className="mt-4 pt-3 border-t border-white/20 grid grid-cols-2 gap-3 text-[12px]">
            <div>
              <span className="text-orange-100 font-medium">You will receive</span>
              <p className="text-[18px] font-black mt-0.5">
                ₹{totalReceive.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="text-right">
              <span className="text-orange-100 font-medium">
                Incl. {bonusPerUsdt}/U bonus
              </span>
              <p className="text-[18px] font-black mt-0.5">
                +₹{bonus.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </div>

        {/* Address Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
              <ShieldCheck className="w-4.5 h-4.5 text-orange-500" />
              <span>TRC-20 Deposit Address</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10.5px] font-extrabold">
              Tron Network
            </span>
          </div>

          <div className="mt-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="text-[12.5px] font-mono font-bold text-slate-800 break-all leading-relaxed">
              {address}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleCopy("address", address, "TRC20 address")}
            className={`mt-3 w-full h-[46px] rounded-2xl text-[13px] font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
              copiedKey === "address"
                ? "bg-emerald-500 text-white"
                : "bg-orange-50 border border-orange-200 text-orange-600 hover:bg-orange-100"
            }`}
          >
            {copiedKey === "address" ? (
              <>
                <Check className="w-4 h-4 stroke-[2.8]" />
                <span>Address Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Address</span>
              </>
            )}
          </button>

          {/* Countdown */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-[12px] font-bold">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <Clock className="w-3.5 h-3.5" />
                Valid for
              </span>
              <span className={isExpired ? "text-rose-600" : "text-orange-600"}>
                {isExpired ? "Expired" : formatTimer(remaining)}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-linear ${
                  isExpired ? "bg-rose-400" : "bg-orange-500"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Optional TX hash */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <label className="text-[13px] font-extrabold text-slate-800">
            Transaction Hash (TXID){" "}
            <span className="text-slate-400 font-semibold">- optional</span>
          </label>
          <input
            type="text"
            value={txHash}
            onChange={(e) => setTxHash(e.target.value)}
            maxLength={120}
            placeholder="Paste your transfer TXID after paying"
            className="mt-2 w-full h-[48px] rounded-2xl bg-slate-50 border border-slate-200 px-4 text-[12.5px] font-mono font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all"
          />
        </div>

        {/* Notice */}
        <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-orange-700 font-extrabold text-[12.5px]">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            <span>Important Notice</span>
          </div>
          <ol className="text-[12px] text-slate-600 font-medium leading-relaxed space-y-1.5 list-none">
            <li>1. Send only USDT on the TRC-20 (Tron) network.</li>
            <li>2. Transfer the exact amount within the validity window.</li>
            <li>3. Tap &quot;I Have Paid&quot; only after the transfer is sent.</li>
            <li>4. Funds sent on a wrong network cannot be recovered.</li>
          </ol>
        </div>

        {/* Actions */}
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex-1 h-[52px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[14px] font-bold active:scale-95 transition-all"
          >
            Cancel
          </button>
          <motion.button
            type="button"
            disabled={isSubmitting || isExpired || usdtAmount <= 0}
            whileTap={{ scale: 0.97 }}
            onClick={handlePaid}
            className="flex-[1.6] h-[52px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-[14.5px] font-extrabold shadow-[0_8px_22px_rgba(249,115,22,0.32)] disabled:opacity-60 flex items-center justify-center"
          >
            {isSubmitting ? "Submitting..." : "I Have Paid"}
          </motion.button>
        </div>
      </div>
    </div>
  );
}

export default function UsdtDepositPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc]" />}>
      <UsdtDepositContent />
    </Suspense>
  );
}
