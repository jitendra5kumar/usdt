"use client";

import React, { useState } from "react";
import {
  Plus,
  X,
  ChevronDown,
  CheckCircle2,
  Trash2,
  Landmark,
  ShieldCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import { useAppSelector } from "@/redux/hooks";
import {
  useAddBankMutation,
  useDeleteBankMutation,
  useGetBanksQuery,
} from "@/redux/api/bankApi";
import { extractErrorMessage } from "@/services/api";

const POPULAR_BANKS = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Punjab National Bank",
  "Bank of Baroda",
  "Kotak Mahindra Bank",
  "Canara Bank",
  "Union Bank of India",
  "IndusInd Bank",
];

export default function BankPage() {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { data: banksRes, isLoading } = useGetBanksQuery(undefined, {
    skip: !isAuthenticated,
  });
  const [addBank, { isLoading: isAdding }] = useAddBankMutation();
  const [deleteBank] = useDeleteBankMutation();

  const bankAccounts = banksRes?.data ?? [];

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form State
  const [selectedBank, setSelectedBank] = useState("State Bank of India");
  const [isBankDropdownOpen, setIsBankDropdownOpen] = useState(false);
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [upiId, setUpiId] = useState("");

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!accountHolder.trim()) {
      showToast("Please enter Account Holder Name");
      return;
    }
    if (!accountNumber.trim() || accountNumber.length < 8) {
      showToast("Please enter a valid Bank Account Number");
      return;
    }
    if (!ifscCode.trim() || ifscCode.length < 6) {
      showToast("Please enter a valid IFSC Code");
      return;
    }
    if (!upiId.trim() || !upiId.includes("@")) {
      showToast("Please enter a valid UPI ID (e.g. name@upi)");
      return;
    }

    try {
      const response = await addBank({
        bankName: selectedBank,
        accountHolder: accountHolder.trim(),
        accountNumber: accountNumber.trim(),
        ifscCode: ifscCode.trim().toUpperCase(),
        upiId: upiId.trim(),
      }).unwrap();

      setIsModalOpen(false);
      setAccountHolder("");
      setAccountNumber("");
      setIfscCode("");
      setUpiId("");
      showToast(response.message || "Bank account added successfully!");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to add bank account"));
    }
  };

  const handleDeleteAccount = async (id: string) => {
    try {
      const response = await deleteBank(id).unwrap();
      showToast(response.message || "Bank account removed");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to remove bank account"));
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

      {/* Top Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-20">
        <div>
          <h1 className="text-[19px] font-extrabold text-slate-900 tracking-tight">
            Bank Accounts
          </h1>
          <p className="text-[11.5px] text-slate-500 font-medium">
            Manage payout & UPI destinations
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#ff6b00] to-[#ea580c] text-white flex items-center justify-center font-bold active:scale-95 transition-transform shadow-[0_6px_16px_rgba(249,115,22,0.3)]"
          aria-label="Add Bank Account"
        >
          <Plus className="w-5 h-5 stroke-[2.8]" />
        </button>
      </div>

      {/* Main Content */}
      <div className="px-4 pt-5 space-y-4 flex-1">
        {/* Security Banner */}
        <div className="rounded-2xl bg-orange-50/80 border border-orange-200/70 p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-orange-600 flex items-center justify-center shrink-0 shadow-xs">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <p className="text-[12px] text-slate-700 font-medium leading-snug">
            Link your own verified Indian Bank & UPI ID for instant 24/7 P2P settlements.
          </p>
        </div>

        {/* Empty State or Accounts List */}
        {isLoading ? (
          <div className="rounded-3xl bg-white border border-slate-100 p-8 text-center text-sm font-semibold text-slate-400">
            Loading linked bank accounts...
          </div>
        ) : bankAccounts.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-100 p-8 text-center shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-3">
              <Landmark className="w-7 h-7" />
            </div>
            <h3 className="text-[16px] font-extrabold text-slate-900">
              No Bank Accounts Linked
            </h3>
            <p className="text-[13px] text-slate-500 font-medium mt-1 leading-relaxed">
              Add your primary bank account and UPI ID below to start receiving payouts.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {bankAccounts.map((account) => (
              <motion.div
                key={account._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl bg-white border border-slate-100 p-5 relative shadow-[0_8px_28px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                      <Landmark className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <span className="text-[15px] font-extrabold text-slate-900 block leading-tight">
                        {account.bankName}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-600">
                        ● Active for P2P{account.isPrimary ? " • Primary" : ""}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAccount(account._id)}
                    className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 hover:bg-rose-100 flex items-center justify-center active:scale-90 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="pt-3 space-y-2 text-[12.5px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">Account Holder</span>
                    <span className="font-bold text-slate-800">{account.accountHolder}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">Account Number</span>
                    <span className="font-mono text-slate-900 font-bold">
                      •••• •••• {account.accountNumber.slice(-4)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">IFSC Code</span>
                    <span className="font-mono text-orange-600 font-extrabold">{account.ifscCode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">UPI ID</span>
                    <span className="text-emerald-600 font-bold">{account.upiId}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Dashed Add Bank Account Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          whileHover={{ scale: 1.01 }}
          onClick={() => setIsModalOpen(true)}
          className="w-full h-[56px] rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50/40 hover:bg-orange-50 flex items-center justify-center gap-2 text-orange-600 font-extrabold text-[14.5px] transition-all"
        >
          <Plus className="w-5 h-5 stroke-[2.6]" />
          <span>Add New Bank Account</span>
        </motion.button>
      </div>

      {/* Add Bank Account Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 320 }}
              className="relative z-10 w-full max-w-[365px] rounded-3xl bg-white border border-slate-100 p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-[19px] font-extrabold text-slate-900 tracking-tight">
                  Add Bank Account
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-orange-50 hover:text-orange-600 flex items-center justify-center transition-colors"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveAccount} className="space-y-3.5 mt-4">
                {/* Select Bank */}
                <div className="flex flex-col space-y-1 relative">
                  <label className="text-[12px] font-bold text-slate-700">
                    Select Bank
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsBankDropdownOpen(!isBankDropdownOpen)}
                    className="h-[48px] rounded-2xl bg-slate-50 border border-slate-200 px-4 flex items-center justify-between text-slate-900 text-[14px] font-semibold focus:border-orange-500 transition-colors"
                  >
                    <span className="truncate pr-2">{selectedBank}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        isBankDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {isBankDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="absolute top-[68px] left-0 right-0 z-30 max-h-48 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xl py-1 text-left"
                      >
                        {POPULAR_BANKS.map((bank) => (
                          <button
                            key={bank}
                            type="button"
                            onClick={() => {
                              setSelectedBank(bank);
                              setIsBankDropdownOpen(false);
                            }}
                            className={`w-full px-4 py-2.5 text-left text-[13px] font-medium hover:bg-orange-50 transition-colors truncate ${
                              selectedBank === bank
                                ? "text-orange-600 font-bold bg-orange-50/70"
                                : "text-slate-700"
                            }`}
                          >
                            {bank}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Account Holder Name */}
                <div className="flex flex-col space-y-1">
                  <label className="text-[12px] font-bold text-slate-700">
                    Account Holder Name
                  </label>
                  <input
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    placeholder="Name as per Bank Passbook"
                    className="h-[48px] rounded-2xl bg-slate-50 border border-slate-200 px-4 text-[14px] font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:bg-white focus:border-orange-500 transition-all"
                  />
                </div>

                {/* Bank Account Number */}
                <div className="flex flex-col space-y-1">
                  <label className="text-[12px] font-bold text-slate-700">
                    Bank Account Number
                  </label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) =>
                      setAccountNumber(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="e.g. 50100481729381"
                    className="h-[48px] rounded-2xl bg-slate-50 border border-slate-200 px-4 text-[14px] font-mono font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:bg-white focus:border-orange-500 transition-all"
                  />
                </div>

                {/* IFSC Code */}
                <div className="flex flex-col space-y-1">
                  <label className="text-[12px] font-bold text-slate-700">
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    placeholder="E.G. SBIN0000123"
                    className="h-[48px] rounded-2xl bg-slate-50 border border-slate-200 px-4 text-[14px] font-mono font-bold uppercase text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:bg-white focus:border-orange-500 transition-all"
                  />
                </div>

                {/* UPI ID */}
                <div className="flex flex-col space-y-1">
                  <label className="text-[12px] font-bold text-slate-700">
                    UPI ID (Required)
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. name@upi"
                    className="h-[48px] rounded-2xl bg-slate-50 border border-slate-200 px-4 text-[14px] font-mono font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:bg-white focus:border-orange-500 transition-all"
                  />
                </div>

                <div className="pt-2">
                  <motion.button
                    type="submit"
                    disabled={isAdding}
                    whileTap={{ scale: 0.97 }}
                    whileHover={{ scale: 1.01 }}
                    className="w-full h-[50px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white font-extrabold text-[14.5px] shadow-[0_8px_22px_rgba(249,115,22,0.32)] active:brightness-95 transition-all flex items-center justify-center disabled:opacity-70"
                  >
                    {isAdding ? "Saving..." : "Save Bank Account"}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <BottomNav activeTab="bank" onOpenBank={() => setIsModalOpen(true)} />
    </div>
  );
}
