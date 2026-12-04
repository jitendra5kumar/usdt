"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import NewbieBonusModal from "@/components/NewbieBonusModal";
import BottomNav from "@/components/BottomNav";
import { CheckCircle2, Gift } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppSelector } from "@/redux/hooks";
import { useClaimNewbieBonusMutation } from "@/redux/api/bonusApi";
import { extractErrorMessage } from "@/services/api";

export default function PopupPage() {
  const router = useRouter();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const [isOpen, setIsOpen] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [claimNewbieBonus] = useClaimNewbieBonusMutation();

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleClaim = async () => {
    if (!isAuthenticated) {
      setIsOpen(false);
      router.push("/signin");
      return;
    }

    try {
      const response = await claimNewbieBonus().unwrap();
      setIsOpen(false);
      showToast(response.message || "🎉 ₹60 Newbie Bonus claimed successfully!");
    } catch (err) {
      setIsOpen(false);
      showToast(extractErrorMessage(err, "Unable to claim bonus"));
    }
  };

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 justify-between select-none font-sans overflow-hidden">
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

      {/* Center Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        {!isOpen && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={() => setIsOpen(true)}
            className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white font-extrabold text-sm shadow-[0_10px_25px_rgba(249,115,22,0.35)] flex items-center gap-2"
          >
            <Gift className="w-4.5 h-4.5" />
            <span>Open Newbie Bonus Popup</span>
          </motion.button>
        )}
      </div>

      {/* The Popup Modal */}
      <NewbieBonusModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onClaim={handleClaim}
      />

      {/* Bottom Nav docked underneath */}
      <BottomNav activeTab="home" onOpenBank={() => {}} />
    </div>
  );
}
