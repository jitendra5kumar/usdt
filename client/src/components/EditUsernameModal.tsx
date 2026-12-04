"use client";

import React, { useState } from "react";
import { UserCheck, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface EditUsernameModalProps {
  isOpen: boolean;
  currentUsername: string;
  onClose: () => void;
  onSave: (newUsername: string) => void;
  isSaving?: boolean;
}

export default function EditUsernameModal({
  isOpen,
  currentUsername,
  onClose,
  onSave,
  isSaving = false,
}: EditUsernameModalProps) {
  const [draftUsername, setDraftUsername] = useState<string | null>(null);
  const username = draftUsername ?? currentUsername;

  const handleClose = () => {
    setDraftUsername(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || isSaving) return;
    onSave(username.trim());
    setDraftUsername(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 320 }}
            className="relative z-10 w-full max-w-[340px] rounded-3xl bg-white border border-slate-100 p-6 text-center shadow-[0_24px_60px_rgba(15,23,42,0.18)]"
          >
            <button
              type="button"
              onClick={handleClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-orange-50 hover:text-orange-600 flex items-center justify-center transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center mx-auto mb-3">
              <UserCheck className="w-6 h-6" />
            </div>

            {/* Header */}
            <h3 className="text-[19px] font-extrabold text-slate-900 tracking-tight">
              Update Display Name
            </h3>
            <p className="text-[12.5px] text-slate-500 font-medium mt-1">
              Choose a unique profile username
            </p>

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <input
                type="text"
                value={username}
                onChange={(e) => setDraftUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full h-[50px] rounded-2xl bg-slate-50 border border-slate-200 px-4 text-[15px] text-slate-900 font-semibold placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all"
              />

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 h-[46px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-bold active:scale-95 transition-all"
                >
                  Cancel
                </button>

                <motion.button
                  type="submit"
                  disabled={isSaving}
                  whileTap={{ scale: 0.96 }}
                  whileHover={{ scale: 1.01 }}
                  className="flex-1 h-[46px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-[13px] font-bold shadow-[0_8px_20px_rgba(249,115,22,0.3)] active:brightness-95 transition-all flex items-center justify-center disabled:opacity-70"
                >
                  {isSaving ? "Saving..." : "Save Changes"}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
