"use client";

import React, { useState } from "react";
import {
  Search,
  Copy,
  CheckCircle2,
  Clock,
  XCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  useGetAdminWithdrawalsQuery,
  useUpdateAdminWithdrawalStatusMutation,
} from "@/redux/api/adminApi";
import { extractErrorMessage } from "@/services/api";

interface WithdrawalsSectionProps {
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function WithdrawalsSection({
  onNotify,
}: WithdrawalsSectionProps) {
  const [status, setStatus] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data: res, isLoading } = useGetAdminWithdrawalsQuery({
    status,
    search,
    page,
    limit: 15,
  });
  const [updateWithdrawal, { isLoading: isUpdating }] =
    useUpdateAdminWithdrawalStatusMutation();

  const withdrawals = res?.data ?? [];
  const meta = res?.meta;

  const handleAction = async (
    id: string,
    nextStatus: "Completed" | "Rejected"
  ) => {
    try {
      const resp = await updateWithdrawal({
        id,
        status: nextStatus,
        remarks:
          nextStatus === "Completed"
            ? "P2P Bank/UPI settlement completed"
            : "Rejected by admin — balance refunded",
      }).unwrap();
      onNotify(resp.message || `Withdrawal ${nextStatus}`);
    } catch (err) {
      onNotify(extractErrorMessage(err, "Withdrawal update failed"), "error");
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-3xl bg-white border border-slate-200/70 p-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {["All", "Pending", "Completed", "Rejected"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                status === s
                  ? "bg-orange-500 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:text-slate-900"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative flex items-center w-full sm:w-72 h-10 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search SELL #, UPI, Holder, UID..."
            className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Withdrawals Table */}
      <div className="rounded-3xl bg-white border border-slate-200/70 shadow-[0_6px_24px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4">Request / Date</th>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Bank & Account Holder</th>
                <th className="py-3.5 px-4">IFSC & UPI Destination</th>
                <th className="py-3.5 px-4">Payout Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center font-semibold text-slate-400"
                  >
                    Loading withdrawal queue...
                  </td>
                </tr>
              ) : withdrawals.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center font-semibold text-slate-400"
                  >
                    No withdrawal records found.
                  </td>
                </tr>
              ) : (
                withdrawals.map((w) => (
                  <tr
                    key={w._id}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-bold text-slate-900">
                        {w.orderNumber}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(w.createdAt).toLocaleString("en-IN")}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-extrabold text-slate-800">
                        {w.user?.username || "Unknown"}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {w.user?.uid} • {w.user?.mobileNumber}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-extrabold text-slate-900">
                        {w.bankSnapshot.bankName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {w.bankSnapshot.accountHolder} (••••
                        {w.bankSnapshot.accountNumberLast4})
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-emerald-700">
                          {w.bankSnapshot.upiId}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(w.bankSnapshot.upiId);
                            onNotify("UPI ID copied!");
                          }}
                          className="p-1 rounded-md bg-slate-100 hover:bg-orange-50 text-slate-500 hover:text-orange-600"
                          title="Copy UPI"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-[11px] font-mono text-orange-600 font-bold mt-0.5">
                        IFSC: {w.bankSnapshot.ifscCode}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-base font-black text-orange-600">
                        ₹{w.netAmount.toLocaleString("en-IN")}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold ${
                          w.status === "Completed"
                            ? "bg-emerald-50 text-emerald-600"
                            : w.status === "Pending"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {w.status === "Completed" && (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {w.status === "Pending" && (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {w.status === "Rejected" && (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {w.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {w.status === "Pending" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleAction(w._id, "Completed")}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-extrabold shadow-xs transition-colors disabled:opacity-60"
                          >
                            Mark Paid
                          </button>
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleAction(w._id, "Rejected")}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold transition-colors disabled:opacity-60"
                          >
                            Reject & Refund
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-semibold">
                          Processed
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta && meta.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
            <span>
              Page {meta.page} of {meta.totalPages} ({meta.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
