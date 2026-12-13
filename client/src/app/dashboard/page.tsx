"use client";

import React, { useState, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  Wallet,
  Users,
  ShieldCheck,
  Package,
  Megaphone,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppSelector } from "@/redux/hooks";
import { useLogoutMutation } from "@/redux/api/authApi";
import { useGetAdminOverviewQuery } from "@/redux/api/adminApi";
import AdminAuthGate from "@/components/dashboard/AdminAuthGate";
import OverviewSection from "@/components/dashboard/OverviewSection";
import OrdersSection from "@/components/dashboard/OrdersSection";
import WithdrawalsSection from "@/components/dashboard/WithdrawalsSection";
import UsersSection from "@/components/dashboard/UsersSection";
import PackagesSection from "@/components/dashboard/PackagesSection";
import ContentSection from "@/components/dashboard/ContentSection";
import SettingsSection from "@/components/dashboard/SettingsSection";

export type DashboardTab =
  | "overview"
  | "orders"
  | "withdrawals"
  | "users"
  | "admins"
  | "packages"
  | "content"
  | "settings";

const VALID_TABS: DashboardTab[] = [
  "overview",
  "orders",
  "withdrawals",
  "users",
  "admins",
  "packages",
  "content",
  "settings",
];

function DashboardContent() {
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isInitialized } = useAppSelector(
    (state) => state.auth
  );
  const [logout] = useLogoutMutation();

  const isAdmin = isAuthenticated && user?.role === "admin";

  const { data: overviewRes } = useGetAdminOverviewQuery(undefined, {
    skip: !isAdmin,
  });

  const queryTab = searchParams.get("tab") as DashboardTab | null;
  const initialTab: DashboardTab =
    queryTab && VALID_TABS.includes(queryTab) ? queryTab : "overview";

  const [selectedTab, setSelectedTab] = useState<DashboardTab | null>(null);
  const activeTab = selectedTab ?? initialTab;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const notify = (text: string, type: "success" | "error" = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen w-full bg-[#f8fafc] flex items-center justify-center text-sm font-bold text-slate-400">
        Initializing Admin Portal...
      </div>
    );
  }

  if (!isAdmin) {
    return <AdminAuthGate />;
  }

  const pendingOrders = overviewRes?.data?.kpis?.pendingBuyOrdersCount ?? 0;
  const pendingWithdrawals =
    overviewRes?.data?.kpis?.pendingWithdrawalsCount ?? 0;

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "orders",
      label: "Buy Orders",
      icon: ShoppingCart,
      badge: pendingOrders,
    },
    {
      id: "withdrawals",
      label: "Withdrawals",
      icon: Wallet,
      badge: pendingWithdrawals,
    },
    { id: "users", label: "Users", icon: Users },
    { id: "admins", label: "Admins", icon: ShieldCheck },
    { id: "packages", label: "INR Packages", icon: Package },
    { id: "content", label: "Broadcast & Guides", icon: Megaphone },
    { id: "settings", label: "Platform Settings", icon: Settings },
  ];

  const activeTitle =
    navItems.find((n) => n.id === activeTab)?.label || "Overview";

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] text-slate-900 flex font-sans">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 right-4 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold max-w-sm ${
              toast.type === "success"
                ? "bg-white border-emerald-200 text-emerald-700"
                : "bg-white border-rose-200 text-rose-600"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-slate-200/80 shrink-0 sticky top-0 h-screen">
        <div className="p-5 border-b border-slate-100 flex items-center gap-3">
          <Image
            src="/logo.jpg"
            alt="YayaPay Logo"
            width={40}
            height={40}
            priority
            className="w-10 h-10 rounded-2xl object-cover shadow-sm shrink-0"
          />
          <div>
            <h1 className="text-[15px] font-black tracking-tight text-slate-900 leading-none">
              YayaPay Admin
            </h1>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-orange-600 mt-1">
              <Sparkles className="w-3 h-3" />
              Exchange Control
            </span>
          </div>
        </div>

        <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedTab(item.id)}
                className={`w-full px-3.5 py-2.5 rounded-2xl text-xs font-extrabold flex items-center justify-between transition-all ${
                  active
                    ? "bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white shadow-[0_8px_20px_rgba(249,115,22,0.28)]"
                    : "text-slate-600 hover:bg-orange-50/70 hover:text-orange-600"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      active
                        ? "bg-white text-orange-600"
                        : "bg-orange-100 text-orange-700"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2">
          <Link
            href="/home"
            className="w-full h-10 px-3.5 rounded-xl bg-slate-50 hover:bg-orange-50 border border-slate-200/80 text-slate-700 hover:text-orange-600 text-xs font-bold flex items-center justify-between transition-colors"
          >
            <span>Open User App</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => logout()}
            className="w-full h-10 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 300 }}
              className="relative z-10 w-64 bg-white h-full flex flex-col shadow-2xl"
            >
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Image
                    src="/logo.jpg"
                    alt="YayaPay Logo"
                    width={32}
                    height={32}
                    className="w-8 h-8 rounded-xl object-cover shadow-xs"
                  />
                  <span className="text-sm font-black text-slate-900">
                    YayaPay Admin
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-xl bg-slate-100 text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-2xl text-xs font-extrabold flex items-center justify-between ${
                        active
                          ? "bg-orange-500 text-white"
                          : "text-slate-600 hover:bg-orange-50"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[10px] font-black">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-slate-100 space-y-2">
                <Link
                  href="/home"
                  className="w-full h-10 px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-between"
                >
                  <span>User App</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="w-full h-10 rounded-xl bg-rose-50 text-rose-600 text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-7 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight leading-none">
                {activeTitle}
              </h2>
              <p className="text-[11px] text-slate-500 font-medium mt-1">
                Real-time INR & USDT P2P Operations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs font-extrabold text-slate-900">
                {user?.username}
              </span>
              <span className="text-[10.5px] font-bold text-orange-600 uppercase">
                Administrator • {user?.uid}
              </span>
            </div>
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-700 font-black text-xs flex items-center justify-center">
              {user?.username.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 p-4 sm:p-7 max-w-[1440px] w-full mx-auto">
          {activeTab === "overview" && (
            <OverviewSection
              onNavigateTab={(t) => setSelectedTab(t as DashboardTab)}
              onNotify={notify}
            />
          )}
          {activeTab === "orders" && <OrdersSection onNotify={notify} />}
          {activeTab === "withdrawals" && (
            <WithdrawalsSection onNotify={notify} />
          )}
          {activeTab === "users" && (
            <UsersSection key="role-user" accountRole="user" onNotify={notify} />
          )}
          {activeTab === "admins" && (
            <UsersSection
              key="role-admin"
              accountRole="admin"
              onNotify={notify}
            />
          )}
          {activeTab === "packages" && <PackagesSection onNotify={notify} />}
          {activeTab === "content" && <ContentSection onNotify={notify} />}
          {activeTab === "settings" && <SettingsSection onNotify={notify} />}
        </main>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc]" />}>
      <DashboardContent />
    </Suspense>
  );
}
