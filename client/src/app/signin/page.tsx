"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useLoginMutation,
  useForgotPasswordMutation,
} from "@/redux/api/authApi";
import { extractErrorMessage } from "@/services/api";

export default function SignInPage() {
  const router = useRouter();

  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [login, { isLoading: isSigningIn }] = useLoginMutation();
  const [forgotPassword, { isLoading: isSendingReset }] =
    useForgotPasswordMutation();

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleForgotPassword = async () => {
    if (!mobileNumber || mobileNumber.length < 10) {
      showToast("Enter your 10-digit mobile number first to reset password", "error");
      return;
    }
    try {
      const response = await forgotPassword({ mobileNumber }).unwrap();
      showToast(
        response.message || "Password reset OTP sent to your mobile number",
        "success"
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Unable to initiate password reset"), "error");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileNumber || mobileNumber.length < 10) {
      showToast("Please enter a valid 10-digit mobile number", "error");
      return;
    }
    if (!password || password.length < 6) {
      showToast("Please enter your password", "error");
      return;
    }

    try {
      const response = await login({
        mobileNumber,
        password,
      }).unwrap();

      showToast(
        response.message || "Signed in successfully! Entering dashboard...",
        "success"
      );
      setTimeout(() => {
        router.push("/home");
      }, 800);
    } catch (err) {
      showToast(extractErrorMessage(err, "Sign in failed"), "error");
    }
  };

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 justify-between select-none font-sans">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold w-[90%] max-w-[390px] ${toastMessage.type === "success"
                ? "bg-white border-emerald-200 text-emerald-700"
                : "bg-white border-rose-200 text-rose-600"
              }`}
          >
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
            )}
            <span className="flex-1">{toastMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col w-full">
        {/* Vibrant Orange Curved Hero Header */}
        <div className="relative bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#ea580c] pt-10 pb-16 px-6 rounded-b-[40px] text-white overflow-hidden shadow-[0_12px_30px_rgba(249,115,22,0.22)]">
          <div className="absolute -top-12 -right-10 w-44 h-44 rounded-full bg-white/15 blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 left-6 w-28 h-28 rounded-full bg-amber-300/20 blur-xl pointer-events-none" />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <Image
                src="/logo.jpg"
                alt="YayaPay Logo"
                width={48}
                height={48}
                priority
                className="w-12 h-12 rounded-2xl object-cover shadow-lg ring-2 ring-white/30"
              />
              <div>
                <div className="text-[18px] font-black tracking-tight leading-none">
                  YayaPay
                </div>
                <div className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-white text-[10px] font-bold tracking-wider uppercase">
                  <Sparkles className="w-3 h-3" />
                  <span>Secure Exchange Portal</span>
                </div>
              </div>
            </div>
            <h1 className="text-[30px] font-black tracking-tight leading-tight">
              Welcome Back!
            </h1>
            <p className="text-[14px] text-orange-100 font-medium mt-1">
              Sign in to access your INR & USDT wallet
            </p>
          </div>
        </div>

        {/* Overlapping White Form Card */}
        <div className="px-5 -mt-9 relative z-20">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_12px_40px_rgba(15,23,42,0.06)] p-6">
            <form onSubmit={handleSubmit} className="flex flex-col space-y-5">
              {/* Mobile Number Field */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-[12.5px] font-bold text-slate-700">
                  Mobile Number
                </label>
                <div className="flex items-center gap-2">
                  <div className="h-[52px] px-3.5 flex items-center justify-center gap-1 rounded-2xl bg-orange-50 border border-orange-200/70 text-[14px] font-extrabold text-orange-600 shrink-0">
                    <span>🇮🇳</span>
                    <span>+91</span>
                  </div>
                  <div className="relative flex-1 flex items-center h-[52px] rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 focus-within:ring-4 focus-within:ring-orange-500/10 transition-all">
                    <Phone className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                    <input
                      type="tel"
                      maxLength={10}
                      value={mobileNumber}
                      onChange={(e) =>
                        setMobileNumber(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="10-digit mobile number"
                      className="w-full bg-transparent text-[15px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Password Field */}
              <div className="flex flex-col space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[12.5px] font-bold text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={isSendingReset}
                    className="text-[12px] font-bold text-orange-600 hover:text-orange-700 hover:underline transition-all disabled:opacity-60"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative flex items-center h-[52px] rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 focus-within:ring-4 focus-within:ring-orange-500/10 transition-all">
                  <Lock className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-transparent text-[15px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 p-1.5 rounded-xl text-slate-400 hover:text-orange-600 hover:bg-orange-50 transition-colors"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4.5 h-4.5" />
                    ) : (
                      <Eye className="w-4.5 h-4.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* SIGN IN Action Button */}
              <div className="pt-2">
                <motion.button
                  type="submit"
                  disabled={isSigningIn}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full h-[54px] rounded-2xl bg-gradient-to-r from-[#ff6b00] via-[#f97316] to-[#ea580c] text-white font-extrabold text-[15.5px] tracking-wide shadow-[0_10px_25px_rgba(249,115,22,0.32)] hover:shadow-[0_12px_30px_rgba(249,115,22,0.42)] transition-all flex items-center justify-center gap-2 active:brightness-95 disabled:opacity-70"
                >
                  <span>{isSigningIn ? "Signing In..." : "Sign In to Account"}</span>
                  <ArrowRight className="w-4.5 h-4.5" />
                </motion.button>
              </div>
            </form>
          </div>
          {/* Footer Navigation Link */}
          <div className="w-full text-center py-6">
            <p className="text-[14px] text-slate-500 font-medium">
              New to the platform?{" "}
              <Link
                href="/signup"
                className="text-orange-600 font-extrabold hover:underline ml-1 inline-flex items-center active:opacity-80 transition-opacity"
              >
                Create Free Account
              </Link>
            </p>
          </div>
        </div>
      </div>


    </div>
  );
}
