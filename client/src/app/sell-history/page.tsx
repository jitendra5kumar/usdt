"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileSpreadsheet,
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { motion } from "framer-motion";
import { useAppSelector } from "@/redux/hooks";
import { useGetWithdrawalsQuery } from "@/redux/api/withdrawalApi";

const formatSellDate = (iso: string) => {
  try {
    const d = new Date(iso);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  } catch {
    return iso;
  }
};

export default function SellHistoryPage() {
  const router = useRouter();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { data: withdrawalsRes, isLoading } = useGetWithdrawalsQuery(
    { page: 1, limit: 50 },
    { skip: !isAuthenticated }
  );

  const withdrawals = withdrawalsRes?.data ?? [];

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 select-none font-sans overflow-x-hidden">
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
          Sell History
        </h1>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center text-sm font-semibold text-slate-400">
          Loading sell records...
        </div>
      ) : withdrawals.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center -mt-10">
          <div className="w-16 h-16 rounded-3xl bg-orange-50 text-orange-500 flex items-center justify-center mb-3">
            <FileSpreadsheet className="w-8 h-8" />
          </div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[16px] font-extrabold text-slate-800"
          >
            No sell records found
          </motion.p>
          <p className="text-[12.5px] text-slate-500 mt-1">
            Completed withdrawals and P2P sell orders will be listed here.
          </p>
        </div>
      ) : (
        <div className="px-4 py-5 space-y-3">
          {withdrawals.map((item) => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-white border border-slate-100 p-4.5 shadow-[0_6px_24px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex flex-col">
                  <span className="text-[12px] font-mono font-bold text-slate-700">
                    {item.orderNumber}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-0.5">
                    {formatSellDate(item.createdAt)}
                  </span>
                </div>

                <div
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold flex items-center gap-1 ${
                    item.status === "Completed"
                      ? "bg-emerald-50 text-emerald-600 border border-emerald-200/70"
                      : item.status === "Processing"
                      ? "bg-sky-50 text-sky-700 border border-sky-200/70"
                      : item.status === "Pending"
                      ? "bg-orange-50 text-orange-600 border border-orange-200/70"
                      : "bg-rose-50 text-rose-600 border border-rose-200/70"
                  }`}
                >
                  {item.status === "Completed" && (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  {item.status === "Processing" && (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  )}
                  {item.status === "Pending" && <Clock className="w-3 h-3" />}
                  {item.status === "Rejected" && <XCircle className="w-3 h-3" />}
                  <span>{item.status}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <div className="flex flex-col">
                  <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
                    {item.bankSnapshot.bankName}
                  </span>
                  <span className="text-[12.5px] font-mono font-bold text-slate-700 mt-0.5">
                    •••• {item.bankSnapshot.accountNumberLast4} •{" "}
                    {item.bankSnapshot.upiId}
                  </span>
                </div>

                <div className="flex flex-col items-end">
                  <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
                    Payout
                  </span>
                  <span className="text-[19px] font-black text-orange-600 mt-0.5">
                    ₹{item.netAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
