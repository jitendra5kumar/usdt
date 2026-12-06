"use client";

import React, { useState } from "react";
import {
  Search,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from "lucide-react";
import PaginationBar from "./PaginationBar";
import {
  useGetAdminWithdrawalsQuery,
  useUpdateAdminWithdrawalStatusMutation,
  type AdminWithdrawalItem,
} from "@/redux/api/adminApi";
import {
  formatWithdrawalCopyDetails,
  getFullWithdrawalAccountNumber,
} from "@/redux/api/withdrawalApi";
import { extractErrorMessage } from "@/services/api";

interface WithdrawalsSectionProps {
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function WithdrawalsSection({
  onNotify,
}: WithdrawalsSectionProps) {
  const [status, setStatus] = useState<string>("All");
  const [frequency, setFrequency] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [copiedRowId, setCopiedRowId] = useState<string | null>(null);

  const { data: res, isLoading } = useGetAdminWithdrawalsQuery({
    status,
    frequency,
    search,
    page,
    limit: pageSize,
  });

  // Seamless fallback if the running backend process hasn't been restarted with withdrawalAttempt yet
  const serverSupportsFrequency =
    (res?.data?.length ?? 0) > 0 &&
    res?.data?.[0]?.withdrawalAttempt !== undefined;

  const { data: fallbackAllRes, isLoading: isLoadingFallback } =
    useGetAdminWithdrawalsQuery(
      { status: "All", page: 1, limit: 100 },
      { skip: isLoading || serverSupportsFrequency }
    );

  const [updateWithdrawal, { isLoading: isUpdating }] =
    useUpdateAdminWithdrawalStatusMutation();

  let withdrawals: AdminWithdrawalItem[] = res?.data ?? [];
  let totalItems = res?.meta?.total ?? withdrawals.length;
  let totalPages = res?.meta?.totalPages ?? 1;
  let currentPage = res?.meta?.page ?? page;

  if (!serverSupportsFrequency && fallbackAllRes?.data) {
    const rawAll = fallbackAllRes.data;

    // Number each user's withdrawals chronologically (oldest = 1 Bar, 2nd = 2 Bar, 3rd = 3 Bar)
    const chronological = [...rawAll].sort((a, b) => {
      const diff =
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return diff !== 0 ? diff : a._id.localeCompare(b._id);
    });

    const attemptByOrderId = new Map<string, number>();
    const perUserCounter = new Map<string, number>();
    for (const item of chronological) {
      const uKey = item.user?._id || item.user?.uid || item._id;
      const nextAttempt = (perUserCounter.get(uKey) || 0) + 1;
      perUserCounter.set(uKey, nextAttempt);
      attemptByOrderId.set(item._id, nextAttempt);
    }

    const enriched = rawAll.map((item) => {
      const attempt = attemptByOrderId.get(item._id) || 1;
      return {
        ...item,
        withdrawalNumber: attempt,
        withdrawalAttempt: attempt,
      };
    });

    const q = search.trim().toLowerCase();
    const filtered = enriched.filter((item) => {
      if (status !== "All" && item.status !== status) return false;
      const attempt = item.withdrawalAttempt ?? 1;
      if (frequency === "1" && attempt !== 1) return false;
      if (frequency === "2" && attempt !== 2) return false;
      if (frequency === "3" && attempt !== 3) return false;
      if (frequency === "4+" && attempt < 4) return false;

      if (q) {
        const hay = [
          item.orderNumber,
          item.user?.uid,
          item.user?.username,
          item.user?.mobileNumber,
          item.bankSnapshot?.accountHolder,
          getFullWithdrawalAccountNumber(item),
          item.bankSnapshot?.upiId,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    totalItems = filtered.length;
    totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    currentPage = Math.min(page, totalPages);
    withdrawals = filtered.slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize
    );
  }

  const isTableLoading =
    isLoading || (!serverSupportsFrequency && isLoadingFallback && !fallbackAllRes);

  const handleAction = async (
    id: string,
    nextStatus: "Processing" | "Completed" | "Rejected"
  ) => {
    try {
      const resp = await updateWithdrawal({
        id,
        status: nextStatus,
        remarks:
          nextStatus === "Processing"
            ? "Payout currently processing via Bank/UPI"
            : nextStatus === "Completed"
              ? "P2P Bank/UPI settlement completed"
              : "Rejected by admin — balance refunded",
      }).unwrap();
      onNotify(resp.message || `Withdrawal ${nextStatus}`);
    } catch (err) {
      onNotify(extractErrorMessage(err, "Withdrawal update failed"), "error");
    }
  };

  const handleCopyAllDetails = (w: AdminWithdrawalItem) => {
    navigator.clipboard?.writeText(formatWithdrawalCopyDetails(w));
    setCopiedRowId(w._id);
    onNotify("All payout & bank details copied!");
    setTimeout(() => setCopiedRowId(null), 1800);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-3xl bg-white border border-slate-200/70 p-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {["All", "Pending", "Processing", "Completed", "Rejected"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all ${status === s
                ? "bg-orange-500 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:text-slate-900"
                }`}
            >
              {s}
            </button>
          ))}

          <div className="h-5 w-[1px] bg-slate-200 mx-1 hidden sm:block" />

          {[
            { id: "All", label: "All Bar" },
            { id: "1", label: "1 Bar" },
            { id: "2", label: "2 Bar" },
            { id: "3", label: "3 Bar" },
            { id: "4+", label: "4+ Bar" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFrequency(f.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all ${frequency === f.id
                ? "bg-purple-600 border-purple-600 text-white shadow-xs"
                : "bg-white border-slate-200 text-slate-600 hover:border-purple-300 hover:text-purple-700"
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative flex items-center w-full xl:w-72 h-10 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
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
              {isTableLoading ? (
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
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-extrabold text-slate-800">
                          {w.user?.username || "Unknown"}
                        </p>
                        {(w.withdrawalAttempt ?? w.withdrawalNumber) !==
                          undefined && (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${(w.withdrawalAttempt ?? w.withdrawalNumber) === 1
                              ? "bg-purple-100 text-purple-700"
                              : (w.withdrawalAttempt ?? w.withdrawalNumber) === 2
                                ? "bg-sky-100 text-sky-700"
                                : (w.withdrawalAttempt ?? w.withdrawalNumber) === 3
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-700"
                              }`}
                            title={`User ka #${w.withdrawalAttempt ?? w.withdrawalNumber} withdrawal`}
                          >
                            {w.withdrawalAttempt ?? w.withdrawalNumber} Bar
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {w.user?.uid} • {w.user?.mobileNumber}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-extrabold text-slate-900">
                        {w.bankSnapshot.bankName}
                      </p>
                      {/* <p className="text-[11px] text-slate-600 font-semibold mt-0.5">
                        {w.bankSnapshot.accountHolder}
                      </p> */}
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[11.5px] font-mono font-bold text-slate-800">
                          A/C: {getFullWithdrawalAccountNumber(w)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(
                              getFullWithdrawalAccountNumber(w)
                            );
                            onNotify("Account number copied!");
                          }}
                          className="p-1 rounded-md bg-slate-100 hover:bg-orange-50 text-slate-500 hover:text-orange-600"
                          title="Copy Account Number"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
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
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold ${w.status === "Completed"
                            ? "bg-emerald-50 text-emerald-600"
                            : w.status === "Processing"
                              ? "bg-sky-50 text-sky-700"
                              : w.status === "Pending"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-rose-50 text-rose-600"
                          }`}
                      >
                        {w.status === "Completed" && (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {w.status === "Processing" && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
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
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {/* Copy All Details Button */}
                        <button
                          type="button"
                          onClick={() => handleCopyAllDetails(w)}
                          className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors ${copiedRowId === w._id
                              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                              : "bg-slate-50 hover:bg-orange-50 border-slate-200 hover:border-orange-200 text-slate-700 hover:text-orange-600"
                            }`}
                          title="Copy Bank, Account No, IFSC, UPI & Amount"
                        >
                          {copiedRowId === w._id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        {w.status === "Pending" || w.status === "Processing" ? (
                          <>
                            {w.status === "Pending" && (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleAction(w._id, "Processing")}
                                className="px-2.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-extrabold shadow-xs transition-colors disabled:opacity-60"
                              >
                                Processing
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleAction(w._id, "Completed")}
                              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-extrabold shadow-xs transition-colors disabled:opacity-60"
                            >
                              Success
                            </button>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleAction(w._id, "Rejected")}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold transition-colors disabled:opacity-60"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-semibold pl-1">
                            Processed
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
          itemLabel="withdrawals"
        />
      </div>
    </div>
  );
}
