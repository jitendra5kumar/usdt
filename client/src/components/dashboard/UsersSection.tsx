"use client";

import React, { useState } from "react";
import {
  Search,
  SlidersHorizontal,
  X,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useGetAdminUsersQuery,
  useUpdateAdminUserMutation,
} from "@/redux/api/adminApi";
import type { UserProfile } from "@/redux/slices/authSlice";
import { extractErrorMessage } from "@/services/api";

interface UsersSectionProps {
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function UsersSection({ onNotify }: UsersSectionProps) {
  const [roleFilter, setRoleFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data: res, isLoading } = useGetAdminUsersQuery({
    role: roleFilter,
    search,
    page,
    limit: 15,
  });
  const [updateUser, { isLoading: isSaving }] = useUpdateAdminUserMutation();

  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editRole, setEditRole] = useState<"user" | "admin">("user");
  const [editVip, setEditVip] = useState(true);
  const [editVerified, setEditVerified] = useState(true);
  const [balanceDelta, setBalanceDelta] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");

  const users = res?.data ?? [];
  const meta = res?.meta;

  const openManageModal = (u: UserProfile) => {
    setEditingUser(u);
    setEditRole(u.role);
    setEditVip(u.isVip);
    setEditVerified(u.isVerified);
    setBalanceDelta("");
    setAdjustmentReason("");
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const parsedDelta = balanceDelta.trim() ? parseFloat(balanceDelta) : 0;
    if (balanceDelta.trim() && isNaN(parsedDelta)) {
      onNotify("Enter a valid numeric balance adjustment", "error");
      return;
    }

    try {
      const resp = await updateUser({
        id: editingUser._id,
        role: editRole,
        isVip: editVip,
        isVerified: editVerified,
        balanceAdjustment: parsedDelta !== 0 ? parsedDelta : undefined,
        adjustmentReason: adjustmentReason.trim() || undefined,
      }).unwrap();
      setEditingUser(null);
      onNotify(resp.message || "User updated successfully");
    } catch (err) {
      onNotify(extractErrorMessage(err, "Failed to update user"), "error");
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-3xl bg-white border border-slate-200/70 p-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {[
            { key: "All", label: "All Users" },
            { key: "user", label: "Traders" },
            { key: "admin", label: "Admins" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setRoleFilter(item.key);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                roleFilter === item.key
                  ? "bg-orange-500 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative flex items-center w-full sm:w-80 h-10 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search UID, username, mobile, invite code..."
            className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-3xl bg-white border border-slate-200/70 shadow-[0_6px_24px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4">User / UID</th>
                <th className="py-3.5 px-4">Mobile & Invite Code</th>
                <th className="py-3.5 px-4">TCoin Balance</th>
                <th className="py-3.5 px-4">Earnings & Rebates</th>
                <th className="py-3.5 px-4">Badges & Role</th>
                <th className="py-3.5 px-4">Joined</th>
                <th className="py-3.5 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center font-semibold text-slate-400"
                  >
                    Loading platform users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center font-semibold text-slate-400"
                  >
                    No users match your search.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u._id}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 font-black text-xs flex items-center justify-center shrink-0">
                          {u.username.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900">
                            {u.username}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400">
                            UID: {u.uid}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">
                        +91 {u.mobileNumber}
                      </p>
                      <p className="text-[11px] font-mono text-orange-600 font-bold">
                        Code: {u.inviteCode}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-sm font-black text-orange-600">
                        ₹{u.tcoinBalance.toFixed(2)}
                      </p>
                      <p className="text-[11px] text-slate-500 font-semibold">
                        {u.usdtBalance.toFixed(2)} USDT
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-extrabold text-emerald-600">
                        ₹{u.totalEarnings.toFixed(2)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Comm: ₹{u.totalCommission.toFixed(2)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                            u.role === "admin"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {u.role}
                        </span>
                        {u.isVip && (
                          <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-700 text-[10px] font-extrabold">
                            VIP
                          </span>
                        )}
                        {u.isVerified && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            <ShieldCheck className="w-3 h-3" />
                            Verified
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-medium">
                      {new Date(u.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openManageModal(u)}
                        className="px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-600 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Manage</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta && meta.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
            <span>
              Page {meta.page} of {meta.totalPages} ({meta.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manage User & Balance Adjustment Modal */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingUser(null)}
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-slate-100 p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Manage {editingUser.username}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    UID: {editingUser.uid} • Current Balance: ₹
                    {editingUser.tcoinBalance.toFixed(2)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-orange-50 hover:text-orange-600 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveUser} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Account Role
                    </label>
                    <select
                      value={editRole}
                      onChange={(e) =>
                        setEditRole(e.target.value as "user" | "admin")
                      }
                      className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                    >
                      <option value="user">Standard User</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-end gap-2 pb-1">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editVip}
                        onChange={(e) => setEditVip(e.target.checked)}
                        className="accent-orange-500 w-4 h-4"
                      />
                      <span>VIP Badge Enabled</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editVerified}
                        onChange={(e) => setEditVerified(e.target.checked)}
                        className="accent-orange-500 w-4 h-4"
                      />
                      <span>Verified Account</span>
                    </label>
                  </div>
                </div>

                <div className="rounded-2xl bg-orange-50/60 border border-orange-200/70 p-4 space-y-3">
                  <p className="text-xs font-extrabold text-orange-700">
                    Wallet Balance Adjustment (Optional)
                  </p>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Credit (+) or Debit (-) Amount in INR
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={balanceDelta}
                      onChange={(e) => setBalanceDelta(e.target.value)}
                      placeholder="e.g. 500 or -200"
                      className="w-full h-10 rounded-xl bg-white border border-slate-200 px-3 text-sm font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Ledger Note (Shown in Quota History)
                    </label>
                    <input
                      type="text"
                      value={adjustmentReason}
                      onChange={(e) => setAdjustmentReason(e.target.value)}
                      placeholder="e.g. Promotional VIP bonus"
                      className="w-full h-10 rounded-xl bg-white border border-slate-200 px-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="flex-1 h-11 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold shadow-md disabled:opacity-70"
                  >
                    {isSaving ? "Saving..." : "Save Changes"}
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
