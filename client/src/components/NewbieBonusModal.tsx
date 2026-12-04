"use client";

import React from "react";
import { Gift, Sparkles, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface NewbieBonusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClaim: () => void;
}

export default function NewbieBonusModal({
  isOpen,
  onClose,
  onClaim,
}: NewbieBonusModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Translucent Light-Slate Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 24 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            className="relative z-10 w-full max-w-[345px] rounded-[32px] bg-white border border-orange-100 shadow-[0_24px_60px_rgba(249,115,22,0.22)] overflow-hidden text-center"
          >
            {/* Top Festive Orange Header */}
            <div className="relative bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#ea580c] pt-8 pb-10 px-6 overflow-hidden">
              <div className="absolute -top-10 -left-10 w-36 h-36 bg-white/15 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute -bottom-12 -right-8 w-36 h-36 bg-amber-300/25 rounded-full blur-2xl pointer-events-none" />

              <button
                type="button"
                onClick={onClose}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Floating Coins */}
              <motion.div
                animate={{ y: [-4, 4, -4], rotate: [-8, 8, -8] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-6 left-8 w-8 h-8 rounded-full bg-gradient-to-br from-amber-200 to-amber-500 border-2 border-white shadow-md flex items-center justify-center text-xs font-black text-amber-950"
              >
                ₹
              </motion.div>
              <motion.div
                animate={{ y: [4, -4, 4], rotate: [8, -8, 8] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
                className="absolute top-8 right-10 w-7 h-7 rounded-full bg-gradient-to-br from-amber-200 to-amber-500 border-2 border-white shadow-md flex items-center justify-center text-[11px] font-black text-amber-950"
              >
                ₹
              </motion.div>

              <div className="w-20 h-20 rounded-3xl bg-white shadow-[0_12px_30px_rgba(0,0,0,0.15)] flex items-center justify-center mx-auto relative">
                <Gift className="w-10 h-10 text-orange-500 stroke-[2.2]" />
                <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black uppercase shadow">
                  New
                </span>
              </div>
            </div>

            {/* Body */}
            <div className="px-6 pt-5 pb-6 -mt-5 bg-white rounded-t-3xl relative z-10">
              <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-50 border border-orange-200/70 text-orange-600 text-[11px] font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Welcome Gift Pack</span>
              </div>

              <h2 className="text-[24px] font-black text-slate-900 tracking-tight mt-2.5">
                Newbie Bonus
              </h2>

              <p className="text-[14px] text-slate-500 font-medium mt-1.5 leading-relaxed">
                Complete quick starter steps & unlock an instant{" "}
                <span className="text-orange-600 font-extrabold">₹60</span> cash reward!
              </p>

              {/* Highlight Amount Box */}
              <div className="mt-4 py-3 px-4 rounded-2xl bg-gradient-to-r from-orange-50 via-amber-50/70 to-orange-50 border border-orange-200/70 flex items-center justify-between">
                <span className="text-[12px] font-bold text-slate-600">Bonus Value</span>
                <span className="text-[22px] font-black text-orange-600">₹60.00</span>
              </div>

              {/* Buttons Row */}
              <div className="flex items-center gap-3 mt-5">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 h-[48px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-[13px] font-bold active:scale-95 transition-all"
                >
                  Later
                </button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  whileHover={{ scale: 1.02 }}
                  onClick={onClaim}
                  className="flex-[1.4] h-[48px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-[13.5px] font-extrabold tracking-wide shadow-[0_8px_22px_rgba(249,115,22,0.35)] active:brightness-95 transition-all flex items-center justify-center"
                >
                  Claim ₹60 Now
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
