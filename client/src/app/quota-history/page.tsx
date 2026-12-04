"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Coins } from "lucide-react";
import { motion } from "framer-motion";
import { useAppSelector } from "@/redux/hooks";
import { useGetQuotaHistoryQuery } from "@/redux/api/walletApi";

const formatQuotaDate = (iso: string) => {
  try {
    const d = new Date(iso);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    const ss = String(d.getSeconds()).padStart(2, "0");
    return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
  } catch {
    return iso;
  }
};

export default function QuotaHistoryPage() {
  const router = useRouter();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { data: quotaRes, isLoading } = useGetQuotaHistoryQuery(
    { page: 1, limit: 50 },
    { skip: !isAuthenticated }
  );

  const records = quotaRes?.data ?? [];

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 select-none font-sans overflow-x-hidden pb-10">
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
          Quota History
        </h1>
      </div>

      {/* Main Content Area */}
      <div className="px-4 pt-4 space-y-3.5">
        {isLoading ? (
          <div className="text-center py-12 text-sm font-semibold text-slate-400">
            Loading quota records...
          </div>
        ) : (
          records.map((record) => {
            const isCredit = record.type === "credit";
            return (
              <motion.div
                key={record._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl bg-white border border-slate-100 p-4.5 flex items-center justify-between shadow-[0_6px_24px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-center gap-3.5 min-w-0 pr-2">
                  <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                    <Coins className="w-6 h-6" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[15px] font-extrabold text-slate-900 leading-tight truncate">
                      {record.title}
                    </span>
                    <span className="text-[12px] text-slate-400 mt-1 font-mono">
                      {formatQuotaDate(record.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0">
                  <span
                    className={`text-[14.5px] font-black tracking-tight ${
                      isCredit ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {isCredit ? "+" : "-"}
                    {record.amount.toFixed(2)} {record.currency}
                  </span>
                  <span className="text-[11.5px] font-semibold text-slate-400 mt-1">
                    Bal: ₹{record.balanceAfter.toFixed(2)}
                  </span>
                </div>
              </motion.div>
            );
          })
        )}

        <div className="text-center pt-6">
          <p className="text-[12.5px] font-semibold text-slate-400">
            No more quota records to display
          </p>
        </div>
      </div>
    </div>
  );
}
