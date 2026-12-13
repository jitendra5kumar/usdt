"use client";

import React, { useState } from "react";
import { Save, RefreshCw } from "lucide-react";
import {
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
  type PlatformSettingsRecord,
} from "@/redux/api/adminApi";
import { extractErrorMessage } from "@/services/api";

interface SettingsSectionProps {
  onNotify: (msg: string, type?: "success" | "error") => void;
}

function SettingsForm({
  initial,
  onNotify,
}: {
  initial: PlatformSettingsRecord;
  onNotify: (msg: string, type?: "success" | "error") => void;
}) {
  const [updateSettings, { isLoading }] = useUpdateAdminSettingsMutation();

  const [usdtBaseRateInr, setUsdtBaseRateInr] = useState(
    String(initial.usdtBaseRateInr)
  );
  const [usdtBonusPerUnitInr, setUsdtBonusPerUnitInr] = useState(
    String(initial.usdtBonusPerUnitInr)
  );
  const [trc20Address, setTrc20Address] = useState(initial.trc20Address);
  const [depositValidityMinutes, setDepositValidityMinutes] = useState(
    String(initial.depositValidityMinutes)
  );
  const [inrRewardRateRange, setInrRewardRateRange] = useState(
    initial.inrRewardRateRange
  );
  const [inrSamplePay, setInrSamplePay] = useState(String(initial.inrSamplePay));
  const [inrSampleReceive, setInrSampleReceive] = useState(
    String(initial.inrSampleReceive)
  );
  const [minWithdrawalAmountInr, setMinWithdrawalAmountInr] = useState(
    String(initial.minWithdrawalAmountInr ?? 100)
  );
  const [rynppUserToken, setRynppUserToken] = useState(
    initial.rynppUserToken ?? ""
  );
  const [maintenanceMode, setMaintenanceMode] = useState(
    initial.maintenanceMode
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMinWithdraw = Number(minWithdrawalAmountInr);
    if (!parsedMinWithdraw || parsedMinWithdraw < 1) {
      onNotify("Global minimum withdrawal amount must be at least ₹1", "error");
      return;
    }

    try {
      const resp = await updateSettings({
        usdtBaseRateInr: Number(usdtBaseRateInr),
        usdtBonusPerUnitInr: Number(usdtBonusPerUnitInr),
        trc20Address: trc20Address.trim(),
        depositValidityMinutes: Number(depositValidityMinutes),
        inrRewardRateRange: inrRewardRateRange.trim(),
        inrSamplePay: Number(inrSamplePay),
        inrSampleReceive: Number(inrSampleReceive),
        minWithdrawalAmountInr: parsedMinWithdraw,
        rynppUserToken: rynppUserToken.trim(),
        maintenanceMode,
      }).unwrap();
      onNotify(resp.message || "Settings updated live across platform!");
    } catch (err) {
      onNotify(extractErrorMessage(err, "Failed to update settings"), "error");
    }
  };

  const computedPlatformRate =
    (Number(usdtBaseRateInr) || 0) + (Number(usdtBonusPerUnitInr) || 0);

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      <div className="rounded-3xl bg-white border border-slate-200/70 p-6 shadow-[0_6px_24px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              USDT Exchange & TRC-20 Deposit Configuration
            </h3>
            <p className="text-xs text-slate-500">
              Updates reflect immediately on /home and /buy USDT Calculator
            </p>
          </div>
          <span className="px-3 py-1 rounded-xl bg-orange-50 text-orange-600 text-xs font-black">
            Platform Price: ₹{computedPlatformRate}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Binance Base Price (₹)
            </label>
            <input
              type="number"
              min={1}
              value={usdtBaseRateInr}
              onChange={(e) => setUsdtBaseRateInr(e.target.value)}
              className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Bonus per 1 USDT (₹)
            </label>
            <input
              type="number"
              min={0}
              value={usdtBonusPerUnitInr}
              onChange={(e) => setUsdtBonusPerUnitInr(e.target.value)}
              className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Deposit Window (Minutes)
            </label>
            <input
              type="number"
              min={1}
              max={180}
              value={depositValidityMinutes}
              onChange={(e) => setDepositValidityMinutes(e.target.value)}
              className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1.5">
            Official TRC-20 Receiving Wallet Address
          </label>
          <input
            type="text"
            value={trc20Address}
            onChange={(e) => setTrc20Address(e.target.value)}
            className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-orange-500"
          />
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200/70 p-6 shadow-[0_6px_24px_rgba(15,23,42,0.03)] space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-extrabold text-slate-900">
            INR Payment Gateway (rynpp.com)
          </h3>
          <p className="text-xs text-slate-500">
            Used when creating live INR orders on /buy via https://rynpp.com/api/create-order
          </p>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1.5">
            Rynpp Merchant User Token (user_token)
          </label>
          <input
            type="text"
            value={rynppUserToken}
            onChange={(e) => setRynppUserToken(e.target.value)}
            placeholder="Paste your Rynpp user_token here (or set RYNPP_USER_TOKEN in backend/.env)"
            className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-orange-500"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Callback / Webhook Endpoint:{" "}
            <code className="font-mono text-slate-600">
              https://yourdomain.com/webhook.php
            </code>{" "}
            (or{" "}
            <code className="font-mono text-slate-600">
              /api/v1/orders/rynpp-webhook
            </code>
            )
          </p>
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200/70 p-6 shadow-[0_6px_24px_rgba(15,23,42,0.03)] space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-extrabold text-slate-900">
            Withdrawal & Payout Rules
          </h3>
          <p className="text-xs text-slate-500">
            Global minimum withdrawal limit (can also be overridden per user in User Details)
          </p>
        </div>

        <div className="max-w-sm">
          <label className="text-xs font-bold text-slate-700 block mb-1.5">
            Global Minimum Withdrawal Amount (₹)
          </label>
          <input
            type="number"
            min={1}
            step="1"
            value={minWithdrawalAmountInr}
            onChange={(e) => setMinWithdrawalAmountInr(e.target.value)}
            placeholder="e.g. 100"
            className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-orange-500"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Users cannot submit a withdrawal below ₹{Number(minWithdrawalAmountInr || 0).toLocaleString("en-IN")} unless a custom Need Withdraw Amount is set on their profile.
          </p>
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200/70 p-6 shadow-[0_6px_24px_rgba(15,23,42,0.03)] space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-extrabold text-slate-900">
            INR Home Showcase & System Mode
          </h3>
          <p className="text-xs text-slate-500">
            Controls the Buy Rupee highlight card on /home
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Reward Rate Display
            </label>
            <input
              type="text"
              value={inrRewardRateRange}
              onChange={(e) => setInrRewardRateRange(e.target.value)}
              className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Sample Pay (₹)
            </label>
            <input
              type="number"
              value={inrSamplePay}
              onChange={(e) => setInrSamplePay(e.target.value)}
              className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Sample Receive (₹)
            </label>
            <input
              type="number"
              value={inrSampleReceive}
              onChange={(e) => setInrSampleReceive(e.target.value)}
              className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2.5 pt-2 text-xs font-bold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="accent-orange-500 w-4 h-4"
          />
          <span>Enable System Maintenance Notice Flag</span>
        </label>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="h-12 px-6 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-sm font-extrabold shadow-[0_10px_24px_rgba(249,115,22,0.3)] hover:brightness-105 transition-all inline-flex items-center gap-2 disabled:opacity-70"
      >
        {isLoading ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : (
          <Save className="w-4 h-4" />
        )}
        <span>{isLoading ? "Saving Configuration..." : "Save Platform Settings"}</span>
      </button>
    </form>
  );
}

export default function SettingsSection({ onNotify }: SettingsSectionProps) {
  const { data: res, isLoading } = useGetAdminSettingsQuery();
  const settings = res?.data;

  if (isLoading || !settings) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200/70 p-12 text-center text-xs font-semibold text-slate-400">
        Loading platform settings...
      </div>
    );
  }

  return (
    <SettingsForm
      key={`${settings._id}-${settings.usdtBaseRateInr}-${settings.usdtBonusPerUnitInr}-${settings.trc20Address}-${settings.minWithdrawalAmountInr ?? 100}-${settings.rynppUserToken ?? ""}`}
      initial={settings}
      onNotify={onNotify}
    />
  );
}
