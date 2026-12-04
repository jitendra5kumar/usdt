"use client";

import React, { useState } from "react";
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  useGetAdminBuyOrdersQuery,
  useUpdateAdminOrderStatusMutation,
} from "@/redux/api/adminApi";
import { extractErrorMessage } from "@/services/api";

interface OrdersSectionProps {
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function OrdersSection({ onNotify }: OrdersSectionProps) {
  const [status, setStatus] = useState<string>("All");
  const [type, setType] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data: res, isLoading } = useGetAdminBuyOrdersQuery({
    status,
    type,
    search,
    page,
    limit: 15,
  });
  const [updateOrderStatus, { isLoading: isUpdating }] =
    useUpdateAdminOrderStatusMutation();

  const orders = res?.data ?? [];
  const meta = res?.meta;

  const handleAction = async (id: string, nextStatus: "Completed" | "Cancel") => {
    try {
      const resp = await updateOrderStatus({ id, status: nextStatus }).unwrap();
      onNotify(resp.message || `Order updated to ${nextStatus}`);
    } catch (err) {
      onNotify(extractErrorMessage(err, "Failed to update order"), "error");
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter & Search Toolbar */}
      <div className="rounded-3xl bg-white border border-slate-200/70 p-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {["All", "Confirming", "Completed", "Cancel"].map((s) => (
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

          <div className="h-5 w-[1px] bg-slate-200 mx-1 hidden sm:block" />

          {["All", "INR", "USDT"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setType(t);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                type === t
                  ? "bg-orange-50 border-orange-300 text-orange-700"
                  : "bg-white border-slate-200 text-slate-600 hover:border-orange-200"
              }`}
            >
              {t === "All" ? "All Currencies" : t}
            </button>
          ))}
        </div>

        <div className="relative flex items-center w-full lg:w-72 h-10 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Order #, UTR, UID..."
            className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-3xl bg-white border border-slate-200/70 shadow-[0_6px_24px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4">Order / Date</th>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Type & Amount</th>
                <th className="py-3.5 px-4">Bonus / Return</th>
                <th className="py-3.5 px-4">UTR / Address</th>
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
                    Loading buy orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center font-semibold text-slate-400"
                  >
                    No matching buy orders found.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order._id}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-bold text-slate-900">
                        {order.orderNumber}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(order.createdAt).toLocaleString("en-IN")}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-extrabold text-slate-800">
                        {order.user?.username || "Unknown"}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {order.user?.uid} • {order.user?.mobileNumber}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold mr-1.5 ${
                          order.type === "USDT"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-orange-50 text-orange-700"
                        }`}
                      >
                        {order.type}
                      </span>
                      <span className="font-black text-slate-900 text-sm">
                        {order.type === "INR"
                          ? `₹${order.amount.toLocaleString("en-IN")}`
                          : `${order.amount} USDT`}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-extrabold text-emerald-600 text-sm">
                        ₹{order.totalReturn.toLocaleString("en-IN")}
                      </p>
                      <p className="text-[11px] text-orange-600 font-bold">
                        +₹{order.income} ({order.percent}%)
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600 max-w-[170px] truncate">
                      {order.utrOrTxHash || order.depositAddress || "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold ${
                          order.status === "Completed"
                            ? "bg-emerald-50 text-emerald-600"
                            : order.status === "Confirming"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {order.status === "Completed" && (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {order.status === "Confirming" && (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {order.status === "Cancel" && (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {order.status === "Confirming" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleAction(order._id, "Completed")}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-extrabold shadow-xs transition-colors disabled:opacity-60"
                          >
                            Approve & Settle
                          </button>
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleAction(order._id, "Cancel")}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold transition-colors disabled:opacity-60"
                          >
                            Cancel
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

        {/* Pagination Footer */}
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
