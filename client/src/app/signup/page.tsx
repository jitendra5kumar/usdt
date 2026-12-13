"use client";

import React, { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Phone,
  Lock,
  Ticket,
  ShieldCheck,
  Eye,
  EyeOff,
  Gift,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useRegisterMutation, useSendOtpMutation } from "@/redux/api/authApi";
import { extractErrorMessage } from "@/services/api";

function SignUpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlRefCode =
    searchParams.get("ref")?.trim() || searchParams.get("vcode")?.trim() || "";

  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [customInviteCode, setInvitationCode] = useState<string | null>(null);
  const invitationCode = customInviteCode ?? (urlRefCode || "tp3340vnxr");
  const [otp, setOtp] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [countdown, setCountdown] = useState(0);
  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [sendOtp, { isLoading: isSendingOtp }] = useSendOtpMutation();
  const [register, { isLoading: isRegistering }] = useRegisterMutation();

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSendOtp = async () => {
    if (!mobileNumber || mobileNumber.length < 10) {
      showToast("Please enter a valid 10-digit mobile number", "error");
      return;
    }

    try {
      const response = await sendOtp({
        mobileNumber,
        purpose: "signup",
      }).unwrap();
      setCountdown(60);
      showToast(
        response.message || "OTP sent successfully to your mobile number",
        "success"
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to send OTP"), "error");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileNumber || mobileNumber.length < 10) {
      showToast("Please enter a valid 10-digit mobile number", "error");
      return;
    }
    if (!password || password.length < 6) {
      showToast("Password must be at least 6 characters long", "error");
      return;
    }
    if (password !== confirmPassword) {
      showToast("Passwords do not match", "error");
      return;
    }
    if (!otp || otp.length < 6) {
      showToast("Please enter the verification OTP", "error");
      return;
    }

    try {
      const response = await register({
        mobileNumber,
        password,
        confirmPassword,
        invitationCode,
        otp,
      }).unwrap();

      showToast(
        response.message || "Account created successfully! Redirecting...",
        "success"
      );
      setTimeout(() => {
        router.push("/home");
      }, 900);
    } catch (err) {
      showToast(extractErrorMessage(err, "Registration failed"), "error");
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
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold w-[90%] max-w-[390px] ${
              toastMessage.type === "success"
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
        <div className="relative bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#ea580c] pt-6 pb-14 px-5 rounded-b-[38px] text-white overflow-hidden shadow-[0_12px_30px_rgba(249,115,22,0.2)]">
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/15 blur-2xl pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Link
                href="/signin"
                className="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-sm flex items-center justify-center text-white active:scale-95 transition-all"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="flex items-center gap-2">
                <Image
                  src="/logo.jpg"
                  alt="YayaPay Logo"
                  width={36}
                  height={36}
                  priority
                  className="w-9 h-9 rounded-xl object-cover shadow-md ring-2 ring-white/30"
                />
                <span className="text-[16px] font-black tracking-tight">
                  YayaPay
                </span>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-orange-600 text-[11px] font-extrabold shadow-sm">
              <Gift className="w-3.5 h-3.5" />
              <span>₹60 Signup Bonus</span>
            </div>
          </div>

          <div className="relative z-10 px-1">
            <h1 className="text-[27px] font-black tracking-tight leading-tight">
              Create Free Account
            </h1>
            <p className="text-[13.5px] text-orange-100 font-medium mt-0.5">
              Start trading INR & USDT with instant payouts
            </p>
          </div>
        </div>

        {/* Overlapping White Form Card */}
        <div className="px-5 -mt-8 relative z-20">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_12px_40px_rgba(15,23,42,0.06)] p-5">
            <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
              {/* Mobile Number Field */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-[12px] font-bold text-slate-700">
                  Mobile Number
                </label>
                <div className="flex items-center gap-2">
                  <div className="h-[48px] px-3 flex items-center justify-center gap-1 rounded-2xl bg-orange-50 border border-orange-200/70 text-[13.5px] font-extrabold text-orange-600 shrink-0">
                    <span>🇮🇳</span>
                    <span>+91</span>
                  </div>
                  <div className="relative flex-1 flex items-center h-[48px] rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 focus-within:ring-4 focus-within:ring-orange-500/10 transition-all">
                    <Phone className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                    <input
                      type="tel"
                      maxLength={10}
                      value={mobileNumber}
                      onChange={(e) =>
                        setMobileNumber(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="10-digit mobile number"
                      className="w-full bg-transparent text-[14.5px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Password Field */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-[12px] font-bold text-slate-700">
                  Password
                </label>
                <div className="relative flex items-center h-[48px] rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 focus-within:ring-4 focus-within:ring-orange-500/10 transition-all">
                  <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create password (min 6 chars)"
                    className="w-full bg-transparent text-[14.5px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 p-1.5 rounded-xl text-slate-400 hover:text-orange-600 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm Password Field */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-[12px] font-bold text-slate-700">
                  Confirm Password
                </label>
                <div className="relative flex items-center h-[48px] rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 focus-within:ring-4 focus-within:ring-orange-500/10 transition-all">
                  <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full bg-transparent text-[14.5px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 p-1.5 rounded-xl text-slate-400 hover:text-orange-600 transition-colors"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Invitation Code Field */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-[12px] font-bold text-slate-700">
                  Invite Code
                </label>
                <div className="relative flex items-center h-[48px] rounded-2xl bg-orange-50/50 border border-orange-200/70 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
                  <Ticket className="w-4 h-4 text-orange-500 mr-2 shrink-0" />
                  <input
                    type="text"
                    value={invitationCode}
                    onChange={(e) => setInvitationCode(e.target.value)}
                    placeholder="Invitation code"
                    className="w-full bg-transparent text-[14.5px] font-bold text-orange-700 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* OTP Field */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-[12px] font-bold text-slate-700">
                  SMS Verification OTP
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 flex items-center h-[48px] rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
                    <ShieldCheck className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                    <input
                      type="text"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder="6-digit OTP"
                      className="w-full bg-transparent text-[14.5px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={countdown > 0 || isSendingOtp}
                    className="h-[48px] px-4 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 text-[13px] font-extrabold whitespace-nowrap active:scale-95 hover:bg-orange-100 disabled:opacity-60 disabled:pointer-events-none transition-all"
                  >
                    {isSendingOtp
                      ? "Sending..."
                      : countdown > 0
                      ? `${countdown}s`
                      : "Get OTP"}
                  </button>
                </div>
              </div>

              {/* Create Account Action Button */}
              <div className="pt-2">
                <motion.button
                  type="submit"
                  disabled={isRegistering}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full h-[52px] rounded-2xl bg-gradient-to-r from-[#ff6b00] via-[#f97316] to-[#ea580c] text-white font-extrabold text-[15.5px] tracking-wide shadow-[0_10px_25px_rgba(249,115,22,0.32)] hover:shadow-[0_12px_30px_rgba(249,115,22,0.42)] transition-all flex items-center justify-center active:brightness-95 disabled:opacity-70"
                >
                  {isRegistering ? "Creating Account..." : "Create Account"}
                </motion.button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Footer Navigation Link */}
      <div className="w-full text-center py-5">
        <p className="text-[14px] text-slate-500 font-medium">
          Already have an account?{" "}
          <Link
            href="/signin"
            className="text-orange-600 font-extrabold hover:underline ml-1 inline-flex items-center active:opacity-80 transition-opacity"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc]" />}>
      <SignUpContent />
    </Suspense>
  );
}
