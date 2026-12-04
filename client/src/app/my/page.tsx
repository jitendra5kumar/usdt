"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Pencil,
  ChevronRight,
  ChevronDown,
  ShoppingCart,
  Tag,
  Coins,
  FileText,
  MessageSquare,
  Headphones,
  Lock,
  LogOut,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  LayoutDashboard,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import EditUsernameModal from "@/components/EditUsernameModal";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  setStatisticsPeriod,
  type TimeFilterPeriod,
} from "@/redux/slices/uiSlice";
import { useGetMeQuery, useLogoutMutation } from "@/redux/api/authApi";
import {
  useGetWalletStatsQuery,
  useUpdateProfileMutation,
} from "@/redux/api/walletApi";
import { extractErrorMessage } from "@/services/api";

export default function MyPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const { user, isAuthenticated, todayProfit: authTodayProfit } = useAppSelector(
    (state) => state.auth
  );
  const timeFilter = useAppSelector((state) => state.ui.statisticsPeriod);

  const [isEditUsernameOpen, setIsEditUsernameOpen] = useState(false);
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const { data: meRes } = useGetMeQuery(undefined, { skip: !isAuthenticated });
  const { data: statsRes } = useGetWalletStatsQuery(timeFilter, {
    skip: !isAuthenticated,
  });

  const [updateProfile, { isLoading: isSavingUsername }] =
    useUpdateProfileMutation();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();

  const username = meRes?.data?.user?.username || user?.username || "WX8261387";
  const uid = meRes?.data?.user?.uid || user?.uid || "WX8261387";
  const isVerified = meRes?.data?.user?.isVerified ?? user?.isVerified ?? true;
  const tcoinBalance = (
    meRes?.data?.tcoinBalance ??
    user?.tcoinBalance ??
    0
  ).toFixed(2);
  const totalEarnings = (
    meRes?.data?.totalEarnings ??
    user?.totalEarnings ??
    0
  ).toFixed(2);
  const todayProfit = (meRes?.data?.todayProfit ?? authTodayProfit ?? 0).toFixed(
    2
  );

  const stats = statsRes?.data;
  const statInr = (stats?.inrAmount ?? 0).toFixed(2);
  const statUsdt = (stats?.usdtAmount ?? 0).toFixed(2);
  const statProfit = (stats?.profitAmount ?? 0).toFixed(2);

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } catch {
      // Proceed with local sign-out even if network error
    }
    setIsLogoutModalOpen(false);
    showToast("Logged out successfully");
    setTimeout(() => {
      router.push("/signin");
    }, 700);
  };

  const handleSaveUsername = async (newUsername: string) => {
    try {
      const response = await updateProfile({ username: newUsername }).unwrap();
      setIsEditUsernameOpen(false);
      showToast(response.message || `Username updated to ${newUsername}!`);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to update username"));
    }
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

      {/* Top Orange Curved Profile Banner */}
      <div className="relative bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#ea580c] pt-7 pb-14 px-5 rounded-b-[36px] text-white shadow-[0_12px_30px_rgba(249,115,22,0.22)] overflow-hidden">
        <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/15 pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white text-orange-600 font-black text-[20px] flex items-center justify-center shadow-md">
              {username.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[19px] font-black tracking-tight leading-tight">
                  {username}
                </span>
                {isVerified && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                    <ShieldCheck className="w-3 h-3" />
                    Verified
                  </span>
                )}
              </div>
              <p className="text-[12.5px] text-orange-100 font-medium mt-0.5">
                UID: {uid}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsEditUsernameOpen(true)}
            className="w-10 h-10 rounded-2xl bg-white/20 hover:bg-white/30 backdrop-blur-sm flex items-center justify-center text-white active:scale-95 transition-all"
            aria-label="Edit Profile"
          >
            <Pencil className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="px-4 -mt-8 space-y-4 relative z-20">
        {/* 2. TCoin Balance & Earnings Floating White Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-4.5 shadow-[0_12px_32px_rgba(15,23,42,0.06)]">
          <div className="grid grid-cols-3 divide-x divide-slate-100 text-center">
            <div className="flex flex-col items-center pr-2">
              <span className="text-[11px] font-bold text-slate-400">TCoin Balance</span>
              <span className="text-[17px] font-black text-orange-600 mt-1">
                ₹{tcoinBalance}
              </span>
            </div>
            <div className="flex flex-col items-center px-2">
              <span className="text-[11px] font-bold text-slate-400">Total Earnings</span>
              <span className="text-[17px] font-black text-slate-900 mt-1">
                ₹{totalEarnings}
              </span>
            </div>
            <div className="flex flex-col items-center pl-2">
              <span className="text-[11px] font-bold text-slate-400">Today&apos;s Profit</span>
              <span className="text-[17px] font-black text-emerald-600 mt-1">
                ₹{todayProfit}
              </span>
            </div>
          </div>
        </div>

        {/* 3. STATISTICS Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] relative">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-extrabold text-slate-900 uppercase tracking-wider">
              Statistics
            </h3>

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                className="h-[30px] px-3 rounded-xl bg-orange-50 border border-orange-200/70 text-orange-600 text-[11.5px] font-bold flex items-center gap-1 active:scale-95 transition-all"
              >
                <span>{timeFilter}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    isFilterDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isFilterDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute right-0 top-[36px] z-30 w-32 rounded-2xl bg-white border border-slate-200 shadow-xl py-1"
                  >
                    {(
                      ["Today", "Yesterday", "This Week", "All Time"] as TimeFilterPeriod[]
                    ).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          dispatch(setStatisticsPeriod(item));
                          setIsFilterDropdownOpen(false);
                          showToast(`Filtered statistics: ${item}`);
                        }}
                        className={`w-full px-3.5 py-2 text-left text-[12px] font-semibold hover:bg-orange-50 transition-colors ${
                          timeFilter === item
                            ? "text-orange-600 font-extrabold bg-orange-50/50"
                            : "text-slate-700"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* 4 Metrics Columns */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-2.5 flex flex-col items-center justify-center text-center">
              <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 font-black text-xs flex items-center justify-center mb-1.5">
                ₹
              </div>
              <span className="text-[12px] font-extrabold text-slate-800">INR</span>
              <span className="text-[10px] text-slate-500 font-semibold mt-0.5">
                ₹{statInr}
              </span>
            </div>

            <Link
              href="/sell"
              className="rounded-2xl bg-orange-50/70 border border-orange-200/70 p-2.5 flex flex-col items-center justify-center text-center hover:bg-orange-100/70 active:scale-95 transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center mb-1.5 shadow-xs">
                <Tag className="w-4 h-4" />
              </div>
              <span className="text-[12px] font-extrabold text-orange-700">Sell</span>
              <span className="text-[10px] text-orange-600 font-semibold mt-0.5">Withdraw</span>
            </Link>

            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-2.5 flex flex-col items-center justify-center text-center">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 font-black text-xs flex items-center justify-center mb-1.5">
                ₮
              </div>
              <span className="text-[12px] font-extrabold text-slate-800">USDT</span>
              <span className="text-[10px] text-slate-500 font-semibold mt-0.5">
                {statUsdt} U
              </span>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-2.5 flex flex-col items-center justify-center text-center">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-1.5">
                <TrendingUp className="w-4 h-4" />
              </div>
              <span className="text-[12px] font-extrabold text-slate-800">Profit</span>
              <span className="text-[10px] text-slate-500 font-semibold mt-0.5">
                ₹{statProfit}
              </span>
            </div>
          </div>
        </div>

        {/* 4. HISTORY Section Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <h3 className="text-[13px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
            Transaction Records
          </h3>

          <div className="divide-y divide-slate-100">
            <Link
              href="/history"
              className="flex items-center justify-between py-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-bold text-slate-800 group-hover:text-orange-600 transition-colors">
                  Buy History
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500" />
            </Link>

            <Link
              href="/sell-history"
              className="flex items-center justify-between py-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Tag className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-bold text-slate-800 group-hover:text-orange-600 transition-colors">
                  Sell History
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500" />
            </Link>

            <Link
              href="/history?type=USDT"
              className="flex items-center justify-between py-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-bold text-slate-800 group-hover:text-orange-600 transition-colors">
                  USDT History
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500" />
            </Link>

            <Link
              href="/quota-history"
              className="flex items-center justify-between py-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-bold text-slate-800 group-hover:text-orange-600 transition-colors">
                  Quota History
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500" />
            </Link>
          </div>
        </div>

        {/* 5. SETTINGS Section Card */}
        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <h3 className="text-[13px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
            Account & Preferences
          </h3>

          <div className="divide-y divide-slate-100">
            {(meRes?.data?.user?.role || user?.role) === "admin" && (
              <Link
                href="/dashboard"
                className="flex items-center justify-between py-3 group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff7a18] to-[#ea580c] text-white flex items-center justify-center shadow-xs">
                    <LayoutDashboard className="w-4 h-4" />
                  </div>
                  <span className="text-[14px] font-extrabold text-orange-600 group-hover:text-orange-700 transition-colors">
                    Admin Dashboard
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-orange-500" />
              </Link>
            )}

            <Link
              href="/messages"
              className="flex items-center justify-between py-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-bold text-slate-800 group-hover:text-orange-600 transition-colors">
                  Broadcast Messages
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500" />
            </Link>

            <button
              type="button"
              onClick={() => showToast("Connecting to 24/7 VIP Customer Service...")}
              className="w-full flex items-center justify-between py-3 group text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Headphones className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-bold text-slate-800 group-hover:text-orange-600 transition-colors">
                  Customer Service
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500" />
            </button>

            <Link
              href="/change-password"
              className="flex items-center justify-between py-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <Lock className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-bold text-slate-800 group-hover:text-orange-600 transition-colors">
                  Change Password
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500" />
            </Link>

            <button
              type="button"
              onClick={() => setIsLogoutModalOpen(true)}
              className="w-full flex items-center justify-between py-3 group text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
                  <LogOut className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-bold text-rose-600 group-hover:text-rose-700 transition-colors">
                  Sign Out
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-rose-300 group-hover:text-rose-500" />
            </button>
          </div>
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {isLogoutModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsLogoutModalOpen(false)}
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              className="relative z-10 w-full max-w-[330px] rounded-3xl bg-white border border-slate-100 p-6 text-center shadow-2xl"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 mx-auto flex items-center justify-center mb-3">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-[19px] font-extrabold text-slate-900">Sign Out?</h3>
              <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
                Are you sure you want to log out of your account?
              </p>
              <div className="flex gap-2.5 mt-5">
                <button
                  type="button"
                  onClick={() => setIsLogoutModalOpen(false)}
                  className="flex-1 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold active:scale-95 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold active:scale-95 transition-all shadow-md disabled:opacity-70"
                >
                  {isLoggingOut ? "Signing Out..." : "Sign Out"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Username Modal */}
      <EditUsernameModal
        isOpen={isEditUsernameOpen}
        currentUsername={username}
        isSaving={isSavingUsername}
        onClose={() => setIsEditUsernameOpen(false)}
        onSave={handleSaveUsername}
      />

      <BottomNav activeTab="my" onOpenBank={() => {}} />
    </div>
  );
}
