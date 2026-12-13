"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  XCircle,
  ReceiptText,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useCancelBuyOrderMutation,
  useConfirmBuyOrderMutation,
  useGetBuyOrdersQuery,
} from "@/redux/api/orderApi";
import { useAppSelector } from "@/redux/hooks";
import { extractErrorMessage } from "@/services/api";

type TabType = "All" | "Confirming" | "Completed" | "Cancel";

const formatOrderDate = (iso: string) => {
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

function BuyHistoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState<TabType>("All");

  const queryType = searchParams.get("type");
  const initialCurrency: "All" | "INR" | "USDT" =
    queryType === "INR" || queryType === "USDT" ? queryType : "All";
  const [overrideCurrency, setCurrencyFilter] = useState<"All" | "INR" | "USDT" | null>(
    null
  );
  const currencyFilter = overrideCurrency ?? initialCurrency;
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const { data: ordersRes, isLoading } = useGetBuyOrdersQuery(
    { status: activeTab, type: currencyFilter, page: 1, limit: 50 },
    { skip: !isAuthenticated }
  );

  const [confirmBuyOrder, { isLoading: isConfirming }] =
    useConfirmBuyOrderMutation();
  const [cancelBuyOrder, { isLoading: isCancelling }] =
    useCancelBuyOrderMutation();

  const tabs: TabType[] = ["All", "Confirming", "Completed", "Cancel"];
  const orders = ordersRes?.data ?? [];

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleConfirm = async (orderId: string) => {
    try {
      const res = await confirmBuyOrder({ orderId }).unwrap();
      showToast(res.message || "Order settled successfully!");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to confirm order"));
    }
  };

  const handleCancel = async (orderId: string) => {
    try {
      const res = await cancelBuyOrder(orderId).unwrap();
      showToast(res.message || "Order cancelled");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to cancel order"));
    }
  };

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 select-none font-sans overflow-x-hidden">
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
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-600 flex items-center justify-center active:scale-95 transition-all"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[18px] font-extrabold text-slate-900 tracking-tight">
            {currencyFilter === "USDT"
              ? "USDT History"
              : currencyFilter === "INR"
                ? "INR Buy History"
                : "Buy History"}
          </h1>
        </div>

        {currencyFilter !== "All" && (
          <button
            type="button"
            onClick={() => setCurrencyFilter("All")}
            className="px-2.5 py-1 rounded-xl bg-orange-50 text-orange-600 text-xs font-bold hover:bg-orange-100 transition-colors"
          >
            Show All
          </button>
        )}
      </div>

      {/* Pill Filter Bar */}
      <div className="px-4 py-3 bg-white border-b border-slate-100 flex items-center gap-2 overflow-x-auto scrollbar-none">
        {tabs.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-xl text-[13px] font-bold transition-all whitespace-nowrap ${isActive
                  ? "bg-orange-500 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:text-slate-900"
                }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Content Area */}
      <div className="flex-1 flex flex-col px-4 py-6">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center text-sm font-semibold text-slate-400">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center -mt-12 text-center">
            <div className="w-16 h-16 rounded-3xl bg-orange-50 text-orange-500 flex items-center justify-center mb-3">
              <ReceiptText className="w-8 h-8" />
            </div>
            <p className="text-[16px] font-extrabold text-slate-800">
              No buy orders found
            </p>
            <p className="text-[12.5px] text-slate-500 mt-1">
              Your INR & USDT purchase orders will appear here.
            </p>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => router.push("/buy")}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-[12px] font-bold text-orange-600 hover:bg-orange-50 transition-colors shadow-xs"
              >
                + Place a Buy Order
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1 mb-1 text-xs text-slate-500 font-medium">
              <span>Showing {orders.length} order(s)</span>
            </div>

            <AnimatePresence>
              {orders.map((order) => (
                <motion.div
                  key={order._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="rounded-3xl bg-white border border-slate-100 p-4.5 shadow-[0_6px_24px_rgba(15,23,42,0.04)]"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex flex-col">
                      <span className="text-[12px] font-mono font-bold text-slate-700">
                        {order.orderNumber}
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5">
                        {formatOrderDate(order.createdAt)}
                      </span>
                    </div>

                    <div
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold flex items-center gap-1 ${order.status === "Completed"
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-200/70"
                          : order.status === "Confirming"
                            ? "bg-orange-50 text-orange-600 border border-orange-200/70"
                            : "bg-rose-50 text-rose-600 border border-rose-200/70"
                        }`}
                    >
                      {order.status === "Completed" && (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {order.status === "Confirming" && (
                        <Clock className="w-3 h-3" />
                      )}
                      {order.status === "Cancel" && <XCircle className="w-3 h-3" />}
                      <span>{order.status}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3">
                    <div className="flex flex-col">
                      <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
                        Amount ({order.type})
                      </span>
                      <span className="text-[20px] font-black text-slate-900 mt-0.5">
                        {order.type === "INR"
                          ? `₹${order.amount.toLocaleString("en-IN")}`
                          : `${order.amount} USDT`}
                      </span>
                    </div>

                    <div className="flex flex-col items-end">
                      <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
                        Total Return
                      </span>
                      <span className="text-[18px] font-extrabold text-emerald-600 mt-0.5">
                        ₹{order.totalReturn.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  {order.status === "Confirming" &&
                    order.type === "INR" &&
                    order.paymentUrl && (
                      <div className="mt-3 pt-3 border-t border-slate-100 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              `/inr-payment?orderId=${encodeURIComponent(order._id)}`
                            )
                          }
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold shadow-xs active:scale-95 transition-all"
                        >
                          Pay Now →
                        </button>
                      </div>
                    )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BuyHistoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc]" />}>
      <BuyHistoryContent />
    </Suspense>
  );
}
