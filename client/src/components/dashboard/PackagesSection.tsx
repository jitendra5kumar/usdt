"use client";

import React, { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Landmark,
  Gamepad2,
  Timer,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import PaginationBar from "./PaginationBar";
import {
  useCreateAdminPackageMutation,
  useDeleteAdminPackageMutation,
  useGetAdminPackagesQuery,
  useUpdateAdminPackageMutation,
  type AdminPackageItem,
} from "@/redux/api/adminApi";
import {
  GAME_PLATFORMS,
  getGameBadgeClasses,
} from "@/redux/api/orderApi";
import { extractErrorMessage } from "@/services/api";

interface PackagesSectionProps {
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function PackagesSection({ onNotify }: PackagesSectionProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const { data: res, isLoading } = useGetAdminPackagesQuery({
    page,
    limit: pageSize,
  });
  const [createPackage, { isLoading: isCreating }] =
    useCreateAdminPackageMutation();
  const [updatePackage, { isLoading: isUpdating }] =
    useUpdateAdminPackageMutation();
  const [deletePackage] = useDeleteAdminPackageMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<AdminPackageItem | null>(null);
  const [amount, setAmount] = useState("1000");
  const [percent, setPercent] = useState("10");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [gameName, setGameName] = useState<string>("1win");
  const [expirySeconds, setExpirySeconds] = useState("30");
  const [sortOrder, setSortOrder] = useState("1");
  const [isActive, setIsActive] = useState(true);

  const packages = res?.data ?? [];
  const meta = res?.meta;

  const openCreateModal = () => {
    setEditingPkg(null);
    setAmount("1000");
    setPercent("10");
    setPaymentMethod("UPI");
    setGameName("1win");
    setExpirySeconds("30");
    setSortOrder(String((meta?.total ?? packages.length) + 1));
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (pkg: AdminPackageItem, fallbackIdx = 0) => {
    setEditingPkg(pkg);
    setAmount(String(pkg.amount));
    setPercent(String(pkg.percent));
    setPaymentMethod(pkg.paymentMethod || "UPI");
    setGameName(
      pkg.gameName || GAME_PLATFORMS[fallbackIdx % GAME_PLATFORMS.length]
    );
    setExpirySeconds(String(pkg.expirySeconds ?? 30));
    setSortOrder(String(pkg.sortOrder ?? 0));
    setIsActive(pkg.isActive);
    setIsModalOpen(true);
  };

  const numAmt = parseFloat(amount) || 0;
  const numPct = parseFloat(percent) || 0;
  const previewIncome = Math.round((numAmt * numPct) / 100);
  const previewReturn = numAmt + previewIncome;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numAmt <= 0) {
      onNotify("Enter a valid package amount", "error");
      return;
    }
    if (!gameName.trim()) {
      onNotify("Please select or enter a game name", "error");
      return;
    }

    const parsedExpirySec = Math.min(
      3600,
      Math.max(5, parseInt(expirySeconds || "30", 10) || 30)
    );

    const payload = {
      amount: numAmt,
      percent: numPct,
      income: previewIncome,
      totalReturn: previewReturn,
      paymentMethod: paymentMethod.trim() || "UPI",
      gameName: gameName.trim(),
      expirySeconds: parsedExpirySec,
      sortOrder: parseInt(sortOrder || "0", 10),
      isActive,
    };

    try {
      if (editingPkg) {
        const resp = await updatePackage({
          id: editingPkg._id,
          ...payload,
        }).unwrap();
        onNotify(resp.message || "Package updated");
      } else {
        const resp = await createPackage(payload).unwrap();
        onNotify(resp.message || "Package created");
      }
      setIsModalOpen(false);
    } catch (err) {
      onNotify(extractErrorMessage(err, "Failed to save package"), "error");
    }
  };

  const handleToggleActive = async (pkg: AdminPackageItem, idx: number) => {
    try {
      await updatePackage({
        id: pkg._id,
        amount: pkg.amount,
        percent: pkg.percent,
        income: pkg.income,
        totalReturn: pkg.totalReturn,
        paymentMethod: pkg.paymentMethod,
        gameName:
          pkg.gameName || GAME_PLATFORMS[idx % GAME_PLATFORMS.length],
        expirySeconds: pkg.expirySeconds ?? 30,
        sortOrder: pkg.sortOrder,
        isActive: !pkg.isActive,
      }).unwrap();
      onNotify(
        `Package ₹${pkg.amount} ${!pkg.isActive ? "activated" : "paused"}`
      );
    } catch (err) {
      onNotify(extractErrorMessage(err, "Failed to toggle status"), "error");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePackage(id).unwrap();
      if (packages.length === 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      }
      onNotify("Package deleted");
    } catch (err) {
      onNotify(extractErrorMessage(err, "Failed to delete package"), "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            INR P2P Order Packages
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Manage Game Names, Denominations, Expiry Timer & Commission Rates displayed on /buy
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="h-10 px-4 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md hover:brightness-105 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Package</span>
        </button>
      </div>

      {isLoading ? (
        <div className="rounded-3xl bg-white border border-slate-200/70 p-12 text-center text-xs font-semibold text-slate-400">
          Loading packages...
        </div>
      ) : packages.length === 0 ? (
        <div className="rounded-3xl bg-white border border-slate-200/70 p-12 text-center text-xs font-semibold text-slate-400">
          No INR packages configured yet. Click &ldquo;New Package&rdquo; to add one.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {packages.map((pkg, idx) => {
              const displayGame =
                pkg.gameName || GAME_PLATFORMS[idx % GAME_PLATFORMS.length];
              const displayExpirySec = pkg.expirySeconds ?? 30;

              return (
                <div
                  key={pkg._id}
                  className={`rounded-3xl bg-white border p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)] transition-all ${
                    pkg.isActive
                      ? "border-slate-200/80"
                      : "border-slate-200/50 opacity-65"
                  }`}
                >
                  {/* Game Name + Active Status Top Strip */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-extrabold ${getGameBadgeClasses(
                        displayGame
                      )}`}
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      <span>{displayGame}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[10.5px] font-bold">
                        <Timer className="w-3 h-3 text-orange-500" />
                        {displayExpirySec}s expiry
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(pkg, idx)}
                        className={`px-2.5 py-1 rounded-xl text-[10.5px] font-extrabold ${
                          pkg.isActive
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {pkg.isActive ? "Active" : "Paused"}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-slate-900">
                      ₹{pkg.amount.toLocaleString("en-IN")}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-orange-50 text-orange-600 text-[11px] font-bold">
                      <Landmark className="w-3 h-3" />
                      {pkg.paymentMethod}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        Commission ({pkg.percent}%)
                      </span>
                      <p className="text-base font-extrabold text-orange-600 mt-0.5">
                        +₹{pkg.income}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        Total Return
                      </span>
                      <p className="text-base font-black text-emerald-600 mt-0.5">
                        ₹{pkg.totalReturn.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openEditModal(pkg, idx)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-orange-50 hover:text-orange-600 text-slate-700 text-xs font-bold inline-flex items-center gap-1 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(pkg._id)}
                      className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                      title="Delete Package"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-3xl bg-white border border-slate-200/70 shadow-[0_4px_20px_rgba(15,23,42,0.03)] overflow-hidden">
            <PaginationBar
              page={meta?.page ?? page}
              totalPages={meta?.totalPages ?? 1}
              totalItems={meta?.total ?? packages.length}
              pageSize={pageSize}
              pageSizeOptions={[6, 9, 12, 24]}
              onPageChange={setPage}
              onPageSizeChange={(next) => {
                setPageSize(next);
                setPage(1);
              }}
              itemLabel="packages"
              className="border-t-0"
            />
          </div>
        </div>
      )}

      {/* Create / Edit Package Modal */}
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
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              className="relative z-10 w-full max-w-lg rounded-3xl bg-white border border-slate-100 p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-lg font-extrabold text-slate-900">
                  {editingPkg ? "Edit INR Package" : "Create INR Package"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="mt-4 space-y-4">
                {/* Game Name Quick Selector + Input */}
                <div>
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-2">
                    <Gamepad2 className="w-3.5 h-3.5 text-orange-500" />
                    <span>Select Game Name</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {GAME_PLATFORMS.map((g) => {
                      const selected =
                        gameName.trim().toLowerCase() === g.toLowerCase();
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGameName(g)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border transition-all ${
                            selected
                              ? "bg-gradient-to-r from-[#ff6b00] to-[#ea580c] border-orange-500 text-white shadow-xs"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-orange-300"
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={gameName}
                    onChange={(e) => setGameName(e.target.value)}
                    placeholder="Or type custom game name..."
                    className="w-full h-10 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-orange-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Amount (₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Commission (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={100}
                      value={percent}
                      onChange={(e) => setPercent(e.target.value)}
                      className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Payment Channel
                    </label>
                    <input
                      type="text"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      placeholder="UPI / Bank"
                      className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Expiry (Seconds)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={3600}
                      value={expirySeconds}
                      onChange={(e) => setExpirySeconds(e.target.value)}
                      className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Sort Priority
                    </label>
                    <input
                      type="number"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                      className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-orange-50/70 border border-orange-200/70 p-3.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 font-semibold">
                      Commission Income:
                    </span>{" "}
                    <span className="font-extrabold text-orange-600">
                      +₹{previewIncome}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold">
                      Total Payout:
                    </span>{" "}
                    <span className="font-black text-emerald-600">
                      ₹{previewReturn.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-orange-500 w-4 h-4"
                  />
                  <span>Visible to users on /buy page</span>
                </label>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 h-11 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating || isUpdating}
                    className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold shadow-md disabled:opacity-70"
                  >
                    {editingPkg ? "Update Package" : "Create Package"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
