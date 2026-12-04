"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  LogOut,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useLoginMutation,
  useLogoutMutation,
  useSendOtpMutation,
} from "@/redux/api/authApi";
import { useAppSelector } from "@/redux/hooks";
import { extractErrorMessage } from "@/services/api";

export default function AdminAuthGate() {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  const [mobileNumber, setMobileNumber] = useState("9999999999");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [sendOtp, { isLoading: isSendingOtp }] = useSendOtpMutation();
  const [login, { isLoading: isLoggingIn }] = useLoginMutation();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSendOtp = async () => {
    if (!mobileNumber || mobileNumber.length < 10) {
      showToast("Enter a valid 10-digit admin mobile number", "error");
      return;
    }
    try {
      const res = await sendOtp({ mobileNumber, purpose: "login" }).unwrap();
      setCountdown(60);
      showToast(res.message || "Admin verification OTP sent", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to send OTP"), "error");
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileNumber || mobileNumber.length < 10) {
      showToast("Enter a valid 10-digit mobile number", "error");
      return;
    }
    if (!password || password.length < 6) {
      showToast("Enter your admin password", "error");
      return;
    }
    if (!otp || otp.length < 6) {
      showToast("Enter the 6-digit verification OTP", "error");
      return;
    }

    try {
      const res = await login({ mobileNumber, password, otp }).unwrap();
      if (res.data?.user?.role !== "admin") {
        showToast("This account does not have admin privileges", "error");
        return;
      }
      showToast("Welcome to the Admin Control Center!", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Admin login failed"), "error");
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] flex flex-col items-center justify-center p-4 relative">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold max-w-md w-[92%] ${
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
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-[430px]">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-orange-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to User App</span>
          </Link>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.08)] overflow-hidden">
          <div className="bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#c2410c] p-6 text-white relative overflow-hidden">
            <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/15 pointer-events-none" />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-[11px] font-extrabold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Control Center</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">
              Dashboard Access
            </h1>
            <p className="text-xs text-orange-100 font-medium mt-1">
              Sign in with an administrator account to manage orders, payouts & users.
            </p>
          </div>

          <div className="p-6 space-y-5">
            {isAuthenticated && user && user.role !== "admin" && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold text-amber-900">
                    Signed in as {user.username} (Standard User)
                  </p>
                  <p className="text-[11.5px] text-amber-700 mt-0.5">
                    Sign out or authenticate below with an Admin account.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={() => logout()}
                  className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-800 text-xs font-bold hover:bg-amber-100 shrink-0 flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Admin Mobile Number
                </label>
                <div className="flex items-center gap-2">
                  <div className="h-12 px-3 rounded-2xl bg-orange-50 border border-orange-200/70 text-xs font-extrabold text-orange-600 flex items-center">
                    +91
                  </div>
                  <div className="flex-1 flex items-center h-12 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
                    <Phone className="w-4 h-4 text-slate-400 mr-2" />
                    <input
                      type="tel"
                      maxLength={10}
                      value={mobileNumber}
                      onChange={(e) =>
                        setMobileNumber(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="10-digit admin mobile"
                      className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Admin Password
                </label>
                <div className="relative flex items-center h-12 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
                  <Lock className="w-4 h-4 text-slate-400 mr-2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 p-1 text-slate-400 hover:text-orange-600"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Verification OTP
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center h-12 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
                    <ShieldCheck className="w-4 h-4 text-slate-400 mr-2" />
                    <input
                      type="text"
                      maxLength={6}
                      value={otp}
                      onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="6-digit OTP"
                      className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={countdown > 0 || isSendingOtp}
                    className="h-12 px-4 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 text-xs font-extrabold hover:bg-orange-100 disabled:opacity-60 transition-all"
                  >
                    {isSendingOtp
                      ? "Sending..."
                      : countdown > 0
                      ? `${countdown}s`
                      : "Get OTP"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white font-extrabold text-sm shadow-[0_10px_24px_rgba(249,115,22,0.3)] hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                <span>
                  {isLoggingIn ? "Authenticating..." : "Enter Admin Dashboard"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5 text-[11.5px] text-slate-500">
              <span className="font-extrabold text-slate-700">
                Seeded Admin Demo:
              </span>{" "}
              Mobile <code className="font-mono font-bold text-orange-600">9999999999</code>{" "}
              • Password{" "}
              <code className="font-mono font-bold text-orange-600">
                AdminPassword123
              </code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
