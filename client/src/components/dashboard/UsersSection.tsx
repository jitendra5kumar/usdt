"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Search,
  Eye,
  Ban,
  Unlock,
  Trash2,
  UserPlus,
  X,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import PaginationBar from "./PaginationBar";
import {
  useCreateAdminUserMutation,
  useDeleteAdminUserMutation,
  useGetAdminUsersQuery,
  useUpdateAdminUserMutation,
} from "@/redux/api/adminApi";
import { useAppSelector } from "@/redux/hooks";
import type { UserProfile } from "@/redux/slices/authSlice";
import { extractErrorMessage } from "@/services/api";

interface UsersSectionProps {
  accountRole: "user" | "admin";
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function UsersSection({
  accountRole,
  onNotify,
}: UsersSectionProps) {
  const currentAdmin = useAppSelector((state) => state.auth.user);

  const [statusFilter, setStatusFilter] = useState<
    "All" | "Active" | "Blocked"
  >("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: res, isLoading } = useGetAdminUsersQuery({
    role: accountRole,
    status: statusFilter,
    search,
    page,
    limit: pageSize,
  });

  const [updateUser, { isLoading: isUpdating }] = useUpdateAdminUserMutation();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteAdminUserMutation();
  const [createUser, { isLoading: isCreating }] = useCreateAdminUserMutation();

  // Delete Confirmation Modal
  const [deletingTarget, setDeletingTarget] = useState<UserProfile | null>(
    null
  );

  // Create Account Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newMobile, setNewMobile] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const accounts = res?.data ?? [];
  const meta = res?.meta;

  const isAdminView = accountRole === "admin";
  const labelSingular = isAdminView ? "Admin" : "User";

  const handleToggleBlock = async (u: UserProfile) => {
    const nextBlocked = !u.isBlocked;
    try {
      await updateUser({
        id: u._id,
        isBlocked: nextBlocked,
      }).unwrap();
      onNotify(
        `${u.username} has been ${nextBlocked ? "blocked" : "unblocked"}!`
      );
    } catch (err) {
      onNotify(
        extractErrorMessage(err, "Failed to update account status"),
        "error"
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    try {
      const resp = await deleteUser(deletingTarget._id).unwrap();
      if (accounts.length === 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      }
      setDeletingTarget(null);
      onNotify(resp.message || "Account deleted permanently");
    } catch (err) {
      onNotify(extractErrorMessage(err, "Failed to delete account"), "error");
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMobile || newMobile.length < 10) {
      onNotify("Enter a valid 10-digit mobile number", "error");
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      onNotify("Password must be at least 6 characters", "error");
      return;
    }

    try {
      const resp = await createUser({
        mobileNumber: newMobile,
        password: newPassword,
        username: newUsername.trim() || undefined,
        role: accountRole,
        isVip: true,
      }).unwrap();
      setIsCreateOpen(false);
      setNewMobile("");
      setNewUsername("");
      setNewPassword("");
      onNotify(resp.message || `${labelSingular} created!`);
    } catch (err) {
      onNotify(
        extractErrorMessage(err, `Failed to create ${labelSingular.toLowerCase()}`),
        "error"
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-3xl bg-white border border-slate-200/70 p-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["All", "Active", "Blocked"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                statusFilter === st
                  ? "bg-orange-500 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:text-slate-900"
              }`}
            >
              {st === "All" ? `All ${labelSingular}s` : st}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex items-center w-full sm:w-72 h-10 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
            <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={`Search ${labelSingular.toLowerCase()} UID, mobile, name...`}
              className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="h-10 px-4 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm hover:brightness-105 transition-all shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add {labelSingular}</span>
          </button>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="rounded-3xl bg-white border border-slate-200/70 shadow-[0_6px_24px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4">{labelSingular} / UID</th>
                <th className="py-3.5 px-4">Mobile & Invite Code</th>
                <th className="py-3.5 px-4">TCoin & USDT</th>
                <th className="py-3.5 px-4">Earnings & Rebates</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4">Joined</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center font-semibold text-slate-400"
                  >
                    Loading {labelSingular.toLowerCase()} accounts...
                  </td>
                </tr>
              ) : accounts.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center font-semibold text-slate-400"
                  >
                    No {labelSingular.toLowerCase()} accounts match your filter.
                  </td>
                </tr>
              ) : (
                accounts.map((u) => {
                  const isSelf = currentAdmin?._id === u._id;
                  return (
                    <tr
                      key={u._id}
                      className={`hover:bg-slate-50/60 transition-colors ${
                        u.isBlocked ? "bg-rose-50/25" : ""
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-9 h-9 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${
                              u.isBlocked
                                ? "bg-rose-100 text-rose-600"
                                : isAdminView
                                ? "bg-purple-100 text-purple-700"
                                : "bg-orange-50 text-orange-600"
                            }`}
                          >
                            {u.username.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-slate-900">
                                {u.username}
                              </span>
                              {isSelf && (
                                <span className="px-1.5 py-0.2 rounded bg-purple-50 text-purple-700 text-[9.5px] font-extrabold">
                                  You
                                </span>
                              )}
                            </div>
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
                          {u.isBlocked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-rose-100 text-rose-700 text-[10.5px] font-extrabold">
                              <Ban className="w-3 h-3" />
                              Blocked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-[10.5px] font-extrabold">
                              <ShieldCheck className="w-3 h-3" />
                              Active
                            </span>
                          )}
                          {u.isVip && (
                            <span className="px-2 py-0.5 rounded-lg bg-orange-100 text-orange-700 text-[10px] font-extrabold">
                              VIP
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-500 font-medium whitespace-nowrap">
                        {new Date(u.createdAt).toLocaleDateString("en-IN")}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {/* View Full Detail Page */}
                          <Link
                            href={`/dashboard/users/${u._id}?from=${
                              isAdminView ? "admins" : "users"
                            }`}
                            className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors"
                            title="View Full Profile, Bank, Orders & Team"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </Link>

                          {/* Block / Unblock */}
                          <button
                            type="button"
                            disabled={isSelf || isUpdating}
                            onClick={() => handleToggleBlock(u)}
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                              u.isBlocked
                                ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                                : "bg-amber-50 hover:bg-amber-100 text-amber-700"
                            }`}
                            title={
                              u.isBlocked ? "Unblock Account" : "Block Account"
                            }
                          >
                            {u.isBlocked ? (
                              <>
                                <Unlock className="w-3.5 h-3.5" />
                                <span>Unblock</span>
                              </>
                            ) : (
                              <>
                                <Ban className="w-3.5 h-3.5" />
                                <span>Block</span>
                              </>
                            )}
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            disabled={isSelf || isDeleting}
                            onClick={() => setDeletingTarget(u)}
                            className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                            title="Delete Account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={meta?.page ?? page}
          totalPages={meta?.totalPages ?? 1}
          totalItems={meta?.total ?? accounts.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
          itemLabel={isAdminView ? "admins" : "users"}
        />
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeletingTarget(null)}
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              className="relative z-10 w-full max-w-sm rounded-3xl bg-white border border-slate-100 p-6 text-center shadow-2xl"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 mx-auto flex items-center justify-center mb-3">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Delete {deletingTarget.username}?
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                This will permanently remove{" "}
                <span className="font-mono font-bold text-slate-700">
                  {deletingTarget.uid}
                </span>{" "}
                (+91 {deletingTarget.mobileNumber}) and their linked bank cards.
              </p>
              <div className="flex items-center gap-2.5 mt-5">
                <button
                  type="button"
                  onClick={() => setDeletingTarget(null)}
                  className="flex-1 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="flex-1 h-11 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-md disabled:opacity-70"
                >
                  {isDeleting ? "Deleting..." : "Delete Account"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create New User / Admin Modal */}
      <AnimatePresence>
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreateOpen(false)}
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-slate-100 p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-lg font-extrabold text-slate-900">
                  Create New {labelSingular}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateAccount} className="mt-4 space-y-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    10-Digit Mobile Number
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={newMobile}
                    onChange={(e) =>
                      setNewMobile(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="e.g. 9876543210"
                    className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Display Username (Optional)
                  </label>
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="Auto-generated UID if left empty"
                    className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Login Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="flex-1 h-11 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold shadow-md disabled:opacity-70"
                  >
                    {isCreating ? "Creating..." : `Create ${labelSingular}`}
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
