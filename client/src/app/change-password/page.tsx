"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Shield,
  CheckCircle2,
  AlertCircle,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useChangePasswordMutation,
  useSendOtpMutation,
} from "@/redux/api/authApi";
import { useAppSelector } from "@/redux/hooks";
import { extractErrorMessage } from "@/services/api";

export default function ChangePasswordPage() {
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);

  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [otp, setOtp] = useState("");

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [countdown, setCountdown] = useState(0);
  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [sendOtp, { isLoading: isSendingOtp }] = useSendOtpMutation();
  const [changePassword, { isLoading: isUpdating }] =
    useChangePasswordMutation();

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
    try {
      const response = await sendOtp({
        mobileNumber: user?.mobileNumber,
        purpose: "change_password",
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      showToast("Password must be at least 6 characters long", "error");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast("Passwords do not match", "error");
      return;
    }
    if (!otp || otp.length < 6) {
      showToast("Please enter the verification OTP", "error");
      return;
    }

    try {
      const response = await changePassword({
        newPassword,
        confirmNewPassword,
        otp,
      }).unwrap();

      showToast(
        response.message || "Password changed successfully!",
        "success"
      );
      setTimeout(() => {
        router.back();
      }, 1000);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to change password"), "error");
    }
  };

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 select-none font-sans overflow-x-hidden pb-8">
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

      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-30">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-600 flex items-center justify-center active:scale-95 transition-all"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[18px] font-extrabold text-slate-900 tracking-tight">
          Change Password
        </h1>
      </div>

      {/* Form Container */}
      <div className="px-4 pt-4 space-y-4">
        {/* Security Notice Card */}
        <div className="rounded-2xl bg-orange-50 border border-orange-200/70 p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-orange-600 flex items-center justify-center shrink-0 shadow-xs">
            <Shield className="w-5 h-5" />
          </div>
          <p className="text-[12.5px] text-slate-700 font-semibold leading-relaxed">
            For your account safety, never share your login password or verification OTP with anyone.
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <form onSubmit={handleSave} className="space-y-4">
            {/* New Password */}
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-bold text-slate-700">
                New Password
              </label>
              <div className="relative flex items-center h-[50px] rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 focus-within:ring-4 focus-within:ring-orange-500/10 transition-all">
                <Lock className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full bg-transparent text-[14.5px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 p-1.5 rounded-xl text-slate-400 hover:text-orange-600 transition-colors"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-bold text-slate-700">
                Confirm New Password
              </label>
              <div className="relative flex items-center h-[50px] rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 focus-within:ring-4 focus-within:ring-orange-500/10 transition-all">
                <Lock className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full bg-transparent text-[14.5px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 p-1.5 rounded-xl text-slate-400 hover:text-orange-600 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* OTP Field */}
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-bold text-slate-700">
                Verification OTP
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1 flex items-center h-[50px] rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
                  <ShieldCheck className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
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
                  className="h-[50px] px-4 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 text-[13px] font-extrabold whitespace-nowrap active:scale-95 hover:bg-orange-100 disabled:opacity-60 disabled:pointer-events-none transition-all"
                >
                  {isSendingOtp
                    ? "Sending..."
                    : countdown > 0
                    ? `${countdown}s`
                    : "Send OTP"}
                </button>
              </div>
            </div>

            {/* Save Button */}
            <div className="pt-3">
              <motion.button
                type="submit"
                disabled={isUpdating}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className="w-full h-[52px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white font-extrabold text-[15px] tracking-wide shadow-[0_10px_24px_rgba(249,115,22,0.32)] active:brightness-95 transition-all flex items-center justify-center disabled:opacity-70"
              >
                {isUpdating ? "Updating..." : "Update Password"}
              </motion.button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
