"use client";

import React, { useState } from "react";
import {
  Users,
  UserPlus,
  TrendingUp,
  ArrowDownLeft,
  Clock,
  Wallet,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  Coins,
  Award,
  ShieldCheck,
} from "lucide-react";
import PaginationBar from "./PaginationBar";
import {
  useGetAdminOverviewQuery,
  useUpdateAdminOrderStatusMutation,
  useUpdateAdminWithdrawalStatusMutation,
} from "@/redux/api/adminApi";
import { getFullWithdrawalAccountNumber } from "@/redux/api/withdrawalApi";
import { extractErrorMessage } from "@/services/api";

interface OverviewSectionProps {
  onNavigateTab: (tab: string) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function OverviewSection({
  onNavigateTab,
  onNotify,
}: OverviewSectionProps) {
  const { data: res, isLoading } = useGetAdminOverviewQuery();
  const [updateOrder, { isLoading: isUpdatingOrder }] =
    useUpdateAdminOrderStatusMutation();
  const [updateWithdrawal, { isLoading: isUpdatingWithdrawal }] =
    useUpdateAdminWithdrawalStatusMutation();

  const overview = res?.data;
  const kpis = overview?.kpis;
  const chartTrend = overview?.chartTrend ?? [];
  const recentOrders = overview?.recentBuyOrders ?? [];
  const recentWithdrawals = overview?.recentWithdrawals ?? [];

  const overviewPageSize = 5;
  const [recentOrderPage, setRecentOrderPage] = useState(1);
  const [recentWithdrawPage, setRecentWithdrawPage] = useState(1);

  const totalRecentOrderPages = Math.max(
    1,
    Math.ceil(recentOrders.length / overviewPageSize)
  );
  const safeOrderPage = Math.min(recentOrderPage, totalRecentOrderPages);
  const pagedRecentOrders = recentOrders.slice(
    (safeOrderPage - 1) * overviewPageSize,
    safeOrderPage * overviewPageSize
  );

  const totalRecentWithdrawPages = Math.max(
    1,
    Math.ceil(recentWithdrawals.length / overviewPageSize)
  );
  const safeWithdrawPage = Math.min(
    recentWithdrawPage,
    totalRecentWithdrawPages
  );
  const pagedRecentWithdrawals = recentWithdrawals.slice(
    (safeWithdrawPage - 1) * overviewPageSize,
    safeWithdrawPage * overviewPageSize
  );

  const maxChartVal = Math.max(
    1000,
    ...chartTrend.map((d) => Math.max(d.depositsInr, d.payoutsInr))
  );

  // Seamless fallback for Today Deposit & Today Withdraw if backend hasn't restarted yet
  const todayChartPoint = chartTrend[chartTrend.length - 1];
  const startOfLocalToday = new Date();
  startOfLocalToday.setHours(0, 0, 0, 0);

  const todayDepositInr =
    kpis?.todayDepositVolumeInr ?? todayChartPoint?.depositsInr ?? 0;
  const todayDepositCount =
    kpis?.todayDepositOrdersCount ?? todayChartPoint?.ordersCount ?? 0;

  const fallbackTodayCompletedWithdrawals = recentWithdrawals.filter(
    (w) =>
      w.status === "Completed" &&
      new Date(w.createdAt).getTime() >= startOfLocalToday.getTime()
  );
  const todayWithdrawInr =
    kpis?.todayWithdrawalsAmountInr ??
    fallbackTodayCompletedWithdrawals.reduce((sum, w) => sum + w.netAmount, 0);
  const todayWithdrawCount =
    kpis?.todayWithdrawalsCount ?? fallbackTodayCompletedWithdrawals.length;

  const handleQuickOrder = async (
    id: string,
    status: "Completed" | "Cancel"
  ) => {
    try {
      const resp = await updateOrder({ id, status }).unwrap();
      onNotify(resp.message || `Order ${status}`);
    } catch (err) {
      onNotify(extractErrorMessage(err, "Order update failed"), "error");
    }
  };

  const handleQuickWithdraw = async (
    id: string,
    status: "Processing" | "Completed" | "Rejected"
  ) => {
    try {
      const resp = await updateWithdrawal({
        id,
        status,
        remarks:
          status === "Processing"
            ? "Processing via Bank/UPI"
            : status === "Completed"
            ? "Approved from Overview"
            : "Rejected & refunded",
      }).unwrap();
      onNotify(resp.message || `Withdrawal ${status}`);
    } catch (err) {
      onNotify(extractErrorMessage(err, "Withdrawal update failed"), "error");
    }
  };

  if (isLoading && !overview) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200/70 p-12 text-center text-sm font-semibold text-slate-400">
        Loading real-time platform analytics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top 6 KPI Cards: Total/Today User, Total/Today Deposit, Total/Today Withdraw */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* 1. Total User */}
        <div
          onClick={() => onNavigateTab("users")}
          className="rounded-3xl bg-white border border-slate-200/70 hover:border-orange-300 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)] cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Total User
            </span>
            <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-3">
            {(kpis?.totalUsers ?? 0).toLocaleString("en-IN")}
          </div>
          <p className="text-xs font-semibold text-slate-500 mt-1.5">
            {kpis?.vipUsers ?? 0} VIP accounts • {kpis?.blockedUsers ?? 0} blocked
          </p>
        </div>

        {/* 2. Today User */}
        <div
          onClick={() => onNavigateTab("users")}
          className="rounded-3xl bg-white border border-slate-200/70 hover:border-orange-300 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)] cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Today User
            </span>
            <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-sky-600 mt-3">
            +{(kpis?.todaySignups ?? 0).toLocaleString("en-IN")}
          </div>
          <p className="text-xs font-semibold text-slate-500 mt-1.5">
            New user registrations today
          </p>
        </div>

        {/* 3. Total Deposit */}
        <div
          onClick={() => onNavigateTab("orders")}
          className="rounded-3xl bg-white border border-slate-200/70 hover:border-emerald-300 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)] cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Total Deposit
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-3">
            ₹{(kpis?.totalDepositVolumeInr ?? 0).toLocaleString("en-IN")}
          </div>
          <p className="text-xs font-semibold text-slate-500 mt-1.5">
            {kpis?.completedOrdersCount ?? 0} settled orders •{" "}
            {kpis?.totalUsdtUnitsVolume ?? 0} USDT
          </p>
        </div>

        {/* 4. Today Deposit */}
        <div
          onClick={() => onNavigateTab("orders")}
          className="rounded-3xl bg-white border border-slate-200/70 hover:border-emerald-300 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)] cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Today Deposit
            </span>
            <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-600 mt-3">
            ₹{todayDepositInr.toLocaleString("en-IN")}
          </div>
          <p className="text-xs font-semibold text-slate-500 mt-1.5">
            {todayDepositCount} deposits completed today
          </p>
        </div>

        {/* 5. Total Withdrawal */}
        <div
          onClick={() => onNavigateTab("withdrawals")}
          className="rounded-3xl bg-white border border-slate-200/70 hover:border-purple-300 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)] cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Total Withdrawal
            </span>
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-3">
            ₹{(kpis?.totalCompletedPayoutsInr ?? 0).toLocaleString("en-IN")}
          </div>
          <p className="text-xs font-semibold text-slate-500 mt-1.5">
            {kpis?.completedWithdrawalsCount ?? 0} completed payouts
          </p>
        </div>

        {/* 6. Today Withdraw */}
        <div
          onClick={() => onNavigateTab("withdrawals")}
          className="rounded-3xl bg-white border border-slate-200/70 hover:border-orange-300 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)] cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Today Withdraw
            </span>
            <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-orange-600 mt-3">
            ₹{todayWithdrawInr.toLocaleString("en-IN")}
          </div>
          <p className="text-xs font-semibold text-slate-500 mt-1.5">
            {todayWithdrawCount} payouts completed today
          </p>
        </div>
      </div>

      {/* Live Queue & Balances Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#ea580c] p-4 text-white flex items-center justify-between shadow-md">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-100">
              Active User Wallet Balances
            </span>
            <p className="text-2xl font-black mt-0.5">
              ₹{(kpis?.totalTcoinLiability ?? 0).toLocaleString("en-IN")}
            </p>
          </div>
          <Coins className="w-8 h-8 text-white/80" />
        </div>

        <div
          onClick={() => onNavigateTab("orders")}
          className="rounded-2xl bg-white border border-slate-200/70 hover:border-orange-300 p-4 flex items-center justify-between cursor-pointer transition-all"
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Confirming Orders
            </span>
            <p className="text-2xl font-black text-orange-600 mt-0.5">
              {kpis?.pendingBuyOrdersCount ?? 0}
            </p>
          </div>
          <Clock className="w-8 h-8 text-amber-500" />
        </div>

        <div
          onClick={() => onNavigateTab("withdrawals")}
          className="rounded-2xl bg-white border border-slate-200/70 hover:border-orange-300 p-4 flex items-center justify-between cursor-pointer transition-all"
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Pending Payouts ({kpis?.pendingWithdrawalsCount ?? 0})
            </span>
            <p className="text-2xl font-black text-slate-900 mt-0.5">
              ₹{(kpis?.pendingWithdrawalsAmountInr ?? 0).toLocaleString("en-IN")}
            </p>
          </div>
          <Wallet className="w-8 h-8 text-rose-500" />
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/70 p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              3-Tier Commissions Paid
            </span>
            <p className="text-2xl font-black text-slate-900 mt-0.5">
              ₹{(kpis?.totalCommissionsPaid ?? 0).toLocaleString("en-IN")}
            </p>
          </div>
          <Award className="w-8 h-8 text-orange-500" />
        </div>
      </div>

      {/* 7-Day Volume Trend Chart */}
      <div className="rounded-3xl bg-white border border-slate-200/70 p-6 shadow-[0_6px_24px_rgba(15,23,42,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              7-Day Cashflow Volume (INR)
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Settled deposits vs withdrawal payouts over the last 7 days
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <span className="w-3 h-3 rounded-sm bg-orange-500" />
              Deposits
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <span className="w-3 h-3 rounded-sm bg-slate-300" />
              Payouts
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4 border-b border-slate-100 pb-3">
          {chartTrend.map((point) => {
            const depHeight = Math.max(
              6,
              Math.round((point.depositsInr / maxChartVal) * 140)
            );
            const payHeight = Math.max(
              6,
              Math.round((point.payoutsInr / maxChartVal) * 140)
            );
            return (
              <div
                key={point.date}
                className="flex flex-col items-center justify-end h-full group"
              >
                <div className="flex items-end gap-1.5 w-full justify-center">
                  <div
                    title={`Deposits: ₹${point.depositsInr.toLocaleString("en-IN")}`}
                    style={{ height: `${depHeight}px` }}
                    className="w-3.5 sm:w-5 rounded-t-lg bg-gradient-to-t from-[#ea580c] to-[#ff7a18] transition-all group-hover:brightness-110"
                  />
                  <div
                    title={`Payouts: ₹${point.payoutsInr.toLocaleString("en-IN")}`}
                    style={{ height: `${payHeight}px` }}
                    className="w-3.5 sm:w-5 rounded-t-lg bg-slate-200 group-hover:bg-slate-300 transition-all"
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-7 gap-3 pt-2.5 text-center">
          {chartTrend.map((point) => (
            <div key={point.date} className="flex flex-col">
              <span className="text-[11px] font-bold text-slate-600">
                {point.label}
              </span>
              <span className="text-[10px] text-slate-400 font-semibold">
                ₹{point.depositsInr.toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Live Action Tables: Recent Buy Orders & Recent Withdrawals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Buy Orders */}
        <div className="rounded-3xl bg-white border border-slate-200/70 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-[15px] font-extrabold text-slate-900">
              Recent Buy Orders
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("orders")}
              className="text-xs font-extrabold text-orange-600 hover:underline"
            >
              View All →
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-8 text-center text-xs font-semibold text-slate-400">
              No buy orders placed yet.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="divide-y divide-slate-100">
                {pagedRecentOrders.map((order) => (
                  <div
                    key={order._id}
                    className="py-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-800 truncate">
                          {order.orderNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-extrabold">
                          {order.type}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-slate-500 mt-0.5 truncate">
                        {order.user?.username || "User"} • Return ₹
                        {order.totalReturn.toLocaleString("en-IN")}
                      </p>
                    </div>

                    {order.status === "Confirming" ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isUpdatingOrder}
                          onClick={() => handleQuickOrder(order._id, "Completed")}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-extrabold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Settle</span>
                        </button>
                        <button
                          type="button"
                          disabled={isUpdatingOrder}
                          onClick={() => handleQuickOrder(order._id, "Cancel")}
                          className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600"
                          title="Cancel Order"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold shrink-0 ${
                          order.status === "Completed"
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {order.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <PaginationBar
                compact
                page={safeOrderPage}
                totalPages={totalRecentOrderPages}
                totalItems={recentOrders.length}
                pageSize={overviewPageSize}
                onPageChange={setRecentOrderPage}
                itemLabel="recent"
              />
            </div>
          )}
        </div>

        {/* Recent Withdrawals */}
        <div className="rounded-3xl bg-white border border-slate-200/70 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-[15px] font-extrabold text-slate-900">
              Recent Sell / Withdrawals
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("withdrawals")}
              className="text-xs font-extrabold text-orange-600 hover:underline"
            >
              View All →
            </button>
          </div>

          {recentWithdrawals.length === 0 ? (
            <p className="py-8 text-center text-xs font-semibold text-slate-400">
              No withdrawal requests yet.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="divide-y divide-slate-100">
                {pagedRecentWithdrawals.map((w) => (
                  <div
                    key={w._id}
                    className="py-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-900">
                          ₹{w.netAmount.toLocaleString("en-IN")}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500 truncate">
                          {w.bankSnapshot.upiId}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-slate-500 mt-0.5 truncate">
                        {w.user?.username || "User"} • {w.bankSnapshot.bankName} (
                        <span className="font-mono font-bold text-slate-700">
                          {getFullWithdrawalAccountNumber(w)}
                        </span>
                        )
                      </p>
                    </div>

                    {w.status === "Pending" || w.status === "Processing" ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {w.status === "Pending" && (
                          <button
                            type="button"
                            disabled={isUpdatingWithdrawal}
                            onClick={() =>
                              handleQuickWithdraw(w._id, "Processing")
                            }
                            className="px-2 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-extrabold"
                          >
                            Processing
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isUpdatingWithdrawal}
                          onClick={() => handleQuickWithdraw(w._id, "Completed")}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-extrabold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Success</span>
                        </button>
                        <button
                          type="button"
                          disabled={isUpdatingWithdrawal}
                          onClick={() => handleQuickWithdraw(w._id, "Rejected")}
                          className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600"
                          title="Reject & Refund"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold shrink-0 ${
                          w.status === "Completed"
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {w.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <PaginationBar
                compact
                page={safeWithdrawPage}
                totalPages={totalRecentWithdrawPages}
                totalItems={recentWithdrawals.length}
                pageSize={overviewPageSize}
                onPageChange={setRecentWithdrawPage}
                itemLabel="recent"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
