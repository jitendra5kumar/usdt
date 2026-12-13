"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  History,
  X,
  Landmark,
  ArrowUpRight,
  Calculator,
  Gamepad2,
  Timer,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setActiveBuyCurrency } from "@/redux/slices/uiSlice";
import {
  GAME_PLATFORMS,
  getGameBadgeClasses,
  orderApi,
  useBuyInrMutation,
  useGetMarketOverviewQuery,
  useGetPackagesQuery,
  type InrPackageItem,
} from "@/redux/api/orderApi";
import { extractErrorMessage } from "@/services/api";

interface LiveInrOrderItem {
  uidKey: string;
  packageId?: string;
  gameName: string;
  amount: number;
  percent: number;
  income: number;
  totalReturn: number;
  paymentMethod: string;
  startedAtMs: number;
  durationMs: number;
  enterFrom: "left" | "right";
  exitTo: "left" | "right";
}

const randomInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const formatRemainingTime = (remainingMs: number) => {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const randomExpiryMs = () => randomInt(10, 30) * 1000; // Random 10s – 30s (max 30s)

const generateRandomInrOrder = (
  filter: string,
  seedIdx = 0,
  preferredGame = "All"
): LiveInrOrderItem => {
  let amount = 1000;
  let percent = 10;

  if (filter === "500 - 1000") {
    amount = randomInt(51, 100) * 10; // ₹510 – ₹1,000
    percent = 10;
  } else if (filter === "1000 - 5000") {
    amount = randomInt(52, 248) * 20; // ₹1,040 – ₹4,960
    percent = amount > 3500 ? 9.5 : 10;
  } else if (filter === "5000+") {
    amount = randomInt(52, 420) * 100; // ₹5,200 – ₹42,000
    percent = amount > 20000 ? 8 : 9;
  } else {
    const bucket = Math.random();
    if (bucket < 0.36) {
      amount = randomInt(52, 99) * 10; // ₹520 – ₹990
      percent = 10;
    } else if (bucket < 0.74) {
      amount = randomInt(55, 245) * 20; // ₹1,100 – ₹4,900
      percent = 10;
    } else {
      amount = randomInt(55, 385) * 100; // ₹5,500 – ₹38,500
      percent = amount > 18000 ? 8 : 9;
    }
  }

  const income = Math.round((amount * percent) / 100);
  const totalReturn = amount + income;
  const enterFrom: "left" | "right" = Math.random() > 0.5 ? "left" : "right";
  const exitTo: "left" | "right" = Math.random() > 0.5 ? "right" : "left";

  const gameName =
    preferredGame !== "All"
      ? preferredGame
      : GAME_PLATFORMS[randomInt(0, GAME_PLATFORMS.length - 1)];

  const durationMs = randomExpiryMs();
  const now = Date.now();

  return {
    uidKey: `live-${now}-${seedIdx}-${Math.random()
      .toString(36)
      .slice(2, 7)}`,
    gameName,
    amount,
    percent,
    income,
    totalReturn,
    paymentMethod: "UPI",
    startedAtMs: now,
    durationMs,
    enterFrom,
    exitTo,
  };
};

const packageToLiveOrder = (
  pkg: InrPackageItem,
  idx: number
): LiveInrOrderItem => {
  const now = Date.now();
  const durationMs = pkg.expirySeconds
    ? Math.min(30, Math.max(10, pkg.expirySeconds)) * 1000
    : randomExpiryMs();

  return {
    uidKey: `pkg-${pkg._id}-${now}-${idx}`,
    packageId: pkg._id,
    gameName: pkg.gameName || GAME_PLATFORMS[idx % GAME_PLATFORMS.length],
    amount: pkg.amount,
    percent: pkg.percent,
    income: pkg.income,
    totalReturn: pkg.totalReturn,
    paymentMethod: pkg.paymentMethod || "UPI",
    startedAtMs: now,
    durationMs,
    enterFrom: idx % 2 === 0 ? "left" : "right",
    exitTo: idx % 2 === 0 ? "right" : "left",
  };
};

const buildCombinedPool = (
  filter: string,
  gameFilter: string,
  dbPackages: InrPackageItem[],
  targetCount = 6
): LiveInrOrderItem[] => {
  const matchingDb = dbPackages
    .map((p, idx) => packageToLiveOrder(p, idx))
    .filter((item) =>
      gameFilter === "All"
        ? true
        : item.gameName.toLowerCase() === gameFilter.toLowerCase()
    );

  const randomCount = Math.max(2, targetCount - matchingDb.length);
  const randomItems = Array.from({ length: randomCount }, (_, idx) =>
    generateRandomInrOrder(filter, idx, gameFilter)
  );

  return [...matchingDb, ...randomItems];
};

export default function BuyPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const activeCurrency = useAppSelector((state) => state.ui.activeBuyCurrency);
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  const [selectedFilter, setSelectedFilter] = useState<string>("All");
  const [selectedGame, setSelectedGame] = useState<string>("All");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Live animated P2P orders + 1s ticker for smooth expiry countdown & progress bars
  const [liveOrders, setLiveOrders] = useState<LiveInrOrderItem[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const buyingKeyRef = useRef<string | null>(null);

  // Queries & Mutations
  const { data: marketRes } = useGetMarketOverviewQuery();
  const { data: packagesRes, isLoading: isLoadingPackages } =
    useGetPackagesQuery(selectedFilter);
  const [buyInr, { isLoading: isBuyingInr }] = useBuyInrMutation();

  // USDT Calculator State
  const [usdtAmount, setUsdtAmount] = useState<number>(1);
  const marketUsdt = marketRes?.data?.usdt;
  const USDT_RATIO = marketUsdt?.binancePriceInr ?? 100;
  const BONUS_PER_USDT = marketUsdt?.bonusPerUsdtInr ?? 20;

  const bonus = usdtAmount * BONUS_PER_USDT;
  const youWillReceive = usdtAmount * USDT_RATIO + bonus;

  // Modals & Active Buy State
  const [buyingOrderKey, setBuyingOrderKey] = useState<string | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  // Prefetch /inr-payment bundle so clicking Buy opens checkout at 0ms
  useEffect(() => {
    router.prefetch("/inr-payment");
  }, [router]);

  // Sync Admin DB packages whenever packagesRes arrives
  useEffect(() => {
    if (activeCurrency !== "INR") return;
    const pkgs = packagesRes?.data ?? [];
    const timer = setTimeout(() => {
      setNowMs(Date.now());
      setLiveOrders(buildCombinedPool(selectedFilter, selectedGame, pkgs, 6));
    }, 40);
    return () => clearTimeout(timer);
  }, [activeCurrency, selectedFilter, selectedGame, packagesRes?.data]);

  // Smooth 200ms ticker — removes & replaces a package ONLY when its 30s progress bar reaches 0%
  useEffect(() => {
    if (activeCurrency !== "INR") return;

    const tickInterval = setInterval(() => {
      const current = Date.now();
      setNowMs(current);

      setLiveOrders((prev) => {
        if (prev.length === 0) return prev;
        let hasExpired = false;
        const surviving: LiveInrOrderItem[] = [];
        const spawned: LiveInrOrderItem[] = [];

        for (const item of prev) {
          const elapsed = current - item.startedAtMs;
          if (
            elapsed >= item.durationMs &&
            item.uidKey !== buyingKeyRef.current
          ) {
            hasExpired = true;
            if (item.packageId) {
              spawned.push({
                ...item,
                uidKey: `pkg-${item.packageId}-${current}-${Math.random()
                  .toString(36)
                  .slice(2, 6)}`,
                startedAtMs: current,
                durationMs: randomExpiryMs(),
                enterFrom: Math.random() > 0.5 ? "left" : "right",
                exitTo: Math.random() > 0.5 ? "right" : "left",
              });
            } else {
              spawned.push(
                generateRandomInrOrder(selectedFilter, 0, selectedGame)
              );
            }
          } else {
            surviving.push(item);
          }
        }

        if (!hasExpired) return prev;
        // Expired card slides out and fresh 30s card enters at top
        return [...spawned, ...surviving];
      });
    }, 200);

    return () => clearInterval(tickInterval);
  }, [activeCurrency, selectedFilter, selectedGame]);

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSelectFilter = (filter: string) => {
    setSelectedFilter(filter);
    setLiveOrders(
      buildCombinedPool(filter, selectedGame, packagesRes?.data ?? [], 6)
    );
  };

  const handleSelectGame = (game: string) => {
    setSelectedGame(game);
    setLiveOrders(
      buildCombinedPool(selectedFilter, game, packagesRes?.data ?? [], 6)
    );
  };

  const handleBuyInr = async (order: LiveInrOrderItem) => {
    if (!isAuthenticated) {
      router.push("/signin");
      return;
    }

    buyingKeyRef.current = order.uidKey;
    setBuyingOrderKey(order.uidKey);

    try {
      const response = await buyInr({
        packageId: order.packageId,
        amount: order.amount,
        percent: order.percent,
        paymentMethod: order.paymentMethod,
        gameName: order.gameName,
      }).unwrap();

      const createdOrder = response.data;

      setLiveOrders((prev) => {
        const remaining = prev.filter((item) => item.uidKey !== order.uidKey);
        return [
          generateRandomInrOrder(selectedFilter, 0, selectedGame),
          ...remaining,
        ];
      });

      if (createdOrder?._id) {
        // Pre-populate RTK Query cache so /inr-payment mounts iframe at 0ms with ZERO extra GET API call!
        dispatch(
          orderApi.util.upsertQueryData(
            "getBuyOrderById",
            createdOrder._id,
            response
          )
        );
        const qp = new URLSearchParams({
          orderId: createdOrder._id,
          ord: createdOrder.orderNumber || "",
          amt: String(createdOrder.amount || order.amount),
          ret: String(createdOrder.totalReturn || order.totalReturn),
        });
        const activeGame = createdOrder.gameName || order.gameName;
        if (activeGame) {
          qp.set("game", activeGame);
        }
        router.push(`/inr-payment?${qp.toString()}`);
        return;
      }

      showToast(
        response.message ||
          `${order.gameName} order for ₹${order.amount.toLocaleString("en-IN")} initiated!`
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to initiate INR order"));
    } finally {
      buyingKeyRef.current = null;
      setBuyingOrderKey(null);
    }
  };

  const handleConfirmUsdt = () => {
    if (usdtAmount <= 0) {
      showToast("Please enter a valid amount");
      return;
    }
    if (!isAuthenticated) {
      router.push("/signin");
      return;
    }
    router.push(`/usdt-deposit?amount=${usdtAmount}`);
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

      {/* Top Sticky Header with Segmented Switcher & History Link */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 py-3.5 flex items-center justify-between">
        {/* Segmented Control */}
        <div className="p-1 rounded-2xl bg-slate-100 flex items-center gap-1">
          <button
            type="button"
            onClick={() => dispatch(setActiveBuyCurrency("INR"))}
            className={`px-5 py-2 rounded-xl text-[13.5px] font-extrabold transition-all ${
              activeCurrency === "INR"
                ? "bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            ₹ INR
          </button>
          <button
            type="button"
            onClick={() => dispatch(setActiveBuyCurrency("USDT"))}
            className={`px-5 py-2 rounded-xl text-[13.5px] font-extrabold transition-all ${
              activeCurrency === "USDT"
                ? "bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            ₮ USDT
          </button>
        </div>

        {/* History Pill Link */}
        <Link
          href={`/history?type=${activeCurrency}`}
          className="h-[38px] px-3.5 rounded-2xl bg-orange-50 border border-orange-200/70 text-orange-600 text-[12.5px] font-bold hover:bg-orange-100 active:scale-95 transition-all flex items-center gap-1.5"
        >
          <History className="w-3.5 h-3.5" />
          <span>{activeCurrency} History</span>
        </Link>
      </div>

      {/* VIEW 1: INR TAB */}
      {activeCurrency === "INR" && (
        <div className="px-4 pt-4 space-y-3.5">
          {/* Amount Filter Chips Carousel */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
            {["All", "500 - 1000", "1000 - 5000", "5000+"].map((filter) => {
              const isActive = selectedFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => handleSelectFilter(filter)}
                  className={`px-4 py-2 rounded-2xl text-[12.5px] font-extrabold whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-orange-500 text-white shadow-[0_4px_12px_rgba(249,115,22,0.28)]"
                      : "bg-white border border-slate-200 text-slate-600 hover:border-orange-200 hover:text-orange-600"
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>

          {/* Game Platform Filter Carousel */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {["All", ...GAME_PLATFORMS].map((game) => {
              const active = selectedGame === game;
              return (
                <button
                  key={game}
                  type="button"
                  onClick={() => handleSelectGame(game)}
                  className={`px-3 py-1.5 rounded-xl text-[11.5px] font-extrabold whitespace-nowrap border transition-all flex items-center gap-1 shrink-0 ${
                    active
                      ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                      : "bg-white border-slate-200/90 text-slate-600 hover:border-orange-300 hover:text-orange-600"
                  }`}
                >
                  {game !== "All" && <Gamepad2 className="w-3 h-3" />}
                  <span>{game === "All" ? "All Games" : game}</span>
                </button>
              );
            })}
          </div>

          {/* Live Status Sub-bar */}
          <div className="flex items-center justify-between px-1">
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-emerald-600">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>Live P2P Game Pool</span>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              Auto-matching in real time
            </span>
          </div>

          {/* Animated Live INR Orders List */}
          <div className="space-y-3 overflow-hidden py-0.5">
            {isLoadingPackages && liveOrders.length === 0 ? (
              <div className="rounded-3xl bg-white border border-slate-100 p-8 text-center text-sm font-semibold text-slate-400">
                Loading live INR P2P orders...
              </div>
            ) : (
              <AnimatePresence initial={false} mode="popLayout">
                {liveOrders.map((order) => {
                  const elapsedMs = Math.max(0, nowMs - order.startedAtMs);
                  const remainingMs = Math.max(0, order.durationMs - elapsedMs);
                  const rawPct = (remainingMs / order.durationMs) * 100;
                  const widthPct = Math.min(100, Math.max(0, rawPct));
                  const progressPct = Math.min(
                    100,
                    Math.max(0, Math.ceil(rawPct))
                  );
                  const isExpiringSoon = remainingMs <= 4000;

                  const barColorClass =
                    widthPct > 50
                      ? "from-emerald-500 to-teal-400"
                      : widthPct > 20
                      ? "from-amber-500 to-orange-500"
                      : "from-rose-500 to-red-600";

                  return (
                    <motion.div
                      key={order.uidKey}
                      layout
                      initial={{
                        opacity: 0,
                        x: order.enterFrom === "left" ? -220 : 220,
                        scale: 0.94,
                      }}
                      animate={{
                        opacity: 1,
                        x: 0,
                        scale: 1,
                      }}
                      exit={{
                        opacity: 0,
                        x: order.exitTo === "left" ? -340 : 340,
                        scale: 0.92,
                        transition: { duration: 0.36, ease: "easeInOut" },
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 26,
                        layout: { duration: 0.32 },
                      }}
                      className="rounded-3xl bg-white border border-slate-100 p-4.5 shadow-[0_6px_24px_rgba(15,23,42,0.04)] hover:border-orange-200 transition-colors"
                    >
                      {/* Game Name + Payment Channel Top Strip */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-extrabold ${getGameBadgeClasses(
                            order.gameName
                          )}`}
                        >
                          <Gamepad2 className="w-3.5 h-3.5" />
                          <span>{order.gameName}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-orange-50 border border-orange-200/70 text-orange-600 text-[11px] font-bold">
                          <Landmark className="w-3 h-3" />
                          <span>{order.paymentMethod || "UPI"}</span>
                        </span>
                      </div>

                      {/* Middle Row: Amount + Buy Button */}
                      <div className="flex items-center justify-between">
                        <span className="text-[26px] font-black text-slate-900 tracking-tight leading-none">
                          ₹{order.amount.toLocaleString("en-IN")}
                        </span>

                        <motion.button
                          type="button"
                          disabled={
                            isBuyingInr && buyingOrderKey === order.uidKey
                          }
                          whileTap={{ scale: 0.94 }}
                          whileHover={{ scale: 1.03 }}
                          onClick={() => handleBuyInr(order)}
                          className="px-5 h-[40px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-[13px] font-extrabold tracking-wide shadow-[0_6px_16px_rgba(249,115,22,0.3)] active:brightness-95 flex items-center gap-1 disabled:opacity-70"
                        >
                          <span>
                            {isBuyingInr && buyingOrderKey === order.uidKey
                              ? "Buying..."
                              : "Buy"}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </motion.button>
                      </div>

                      {/* Live Expiry Countdown + Progress Bar */}
                      <div className="mt-3.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-extrabold">
                          <span
                            className={`inline-flex items-center gap-1 ${
                              isExpiringSoon
                                ? "text-rose-600 animate-pulse"
                                : "text-slate-600"
                            }`}
                          >
                            <Timer className="w-3.5 h-3.5 text-orange-500" />
                            <span>
                              Expires in {formatRemainingTime(remainingMs)}
                            </span>
                          </span>
                          <span
                            className={`font-mono ${
                              isExpiringSoon
                                ? "text-rose-600"
                                : "text-slate-400"
                            }`}
                          >
                            {progressPct}%
                          </span>
                        </div>

                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className={`h-full rounded-full bg-gradient-to-r ${barColorClass} transition-[width] duration-200 ease-linear`}
                          />
                        </div>
                      </div>

                      {/* Bottom Row: Income & Total Return */}
                      <div className="grid grid-cols-2 gap-3 mt-3.5 pt-3 border-t border-slate-100">
                        <div className="flex flex-col">
                          <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
                            COMMISSION INCOME
                          </span>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[17px] font-extrabold text-orange-600">
                              +₹{order.income.toLocaleString("en-IN")}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200/70 text-emerald-600 text-[10.5px] font-extrabold">
                              {order.percent}%
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end">
                          <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
                            TOTAL RETURN
                          </span>
                          <span className="text-[18px] font-black text-emerald-600 mt-0.5 tracking-tight">
                            ₹{order.totalReturn.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: USDT TAB */}
      {activeCurrency === "USDT" && (
        <div className="px-4 pt-4 space-y-4">
          {/* Step Instructions Card */}
          <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
            <h4 className="text-[13px] font-extrabold text-orange-600 uppercase tracking-wider mb-3">
              How USDT Recharge Works
            </h4>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-orange-500 text-white font-extrabold text-[12px] flex items-center justify-center shrink-0">
                  1
                </div>
                <p className="text-[13px] text-slate-700 font-semibold leading-snug pt-0.5">
                  Enter USDT amount and tap Confirm to generate your TRC-20 deposit address.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 font-extrabold text-[12px] flex items-center justify-center shrink-0">
                  2
                </div>
                <p className="text-[13px] text-slate-600 font-medium leading-snug pt-0.5">
                  Transfer exact USDT within the 15-minute validity window.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 font-extrabold text-[12px] flex items-center justify-center shrink-0">
                  3
                </div>
                <p className="text-[13px] text-slate-600 font-medium leading-snug pt-0.5">
                  Submit proof for instant INR + 20% bonus settlement.
                </p>
              </div>
            </div>
          </div>

          {/* Amount Calculator Card */}
          <div className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calculator className="w-4.5 h-4.5 text-orange-500" />
                <h3 className="text-[16px] font-extrabold text-slate-900">
                  USDT Calculator
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-orange-50 text-orange-600 text-[11px] font-extrabold">
                1 USDT = ₹{USDT_RATIO} + ₹{BONUS_PER_USDT}
              </span>
            </div>

            {/* Input Box */}
            <div className="mt-4 rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3.5 flex items-center justify-between focus-within:bg-white focus-within:border-orange-500 focus-within:ring-4 focus-within:ring-orange-500/10 transition-all">
              <input
                type="number"
                min={1}
                value={usdtAmount === 0 ? "" : usdtAmount}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setUsdtAmount(isNaN(val) ? 0 : Math.max(0, val));
                }}
                className="w-full bg-transparent text-[24px] font-black text-slate-900 focus:outline-none placeholder:text-slate-400"
                placeholder="1"
              />
              <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 text-[13px] font-extrabold ml-2">
                USDT
              </span>
            </div>

            {/* Quick preset buttons */}
            <div className="grid grid-cols-4 gap-2 mt-3">
              {[5, 10, 50, 100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setUsdtAmount(preset)}
                  className={`py-2 rounded-xl border text-xs font-extrabold transition-all ${
                    usdtAmount === preset
                      ? "bg-orange-500 border-orange-500 text-white shadow-sm"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:border-orange-200 hover:text-orange-600"
                  }`}
                >
                  +{preset} U
                </button>
              ))}
            </div>

            {/* Calculation Breakdown */}
            <div className="mt-5 rounded-2xl bg-orange-50/70 border border-orange-100 p-4 space-y-2">
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="text-slate-600 font-semibold">
                  20% Order Bonus
                </span>
                <span className="text-emerald-600 font-extrabold">
                  +₹{bonus}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-orange-200/60">
                <span className="text-slate-800 font-bold text-[14px]">
                  Total You Receive
                </span>
                <span className="text-[22px] font-black text-orange-600 tracking-tight">
                  ₹{youWillReceive}
                </span>
              </div>
            </div>

            {/* Confirm & Pay CTA */}
            <div className="pt-5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                whileHover={{ scale: 1.01 }}
                onClick={handleConfirmUsdt}
                className="w-full h-[52px] rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white font-extrabold text-[15px] tracking-wide shadow-[0_8px_22px_rgba(249,115,22,0.32)] active:brightness-95 transition-all flex items-center justify-center"
              >
                Confirm & Get Deposit Address
              </motion.button>
            </div>
          </div>
        </div>
      )}

      {/* History Drawer Modal */}
      <AnimatePresence>
        {isHistoryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsHistoryModalOpen(false)}
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative z-10 w-full max-w-[430px] rounded-t-3xl bg-white border-t border-slate-100 p-5 text-left max-h-[70vh] flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-orange-500" />
                  <h3 className="text-base font-extrabold text-slate-900">
                    {activeCurrency} Order History
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Persistent Mobile Bottom Navigation Bar */}
      <BottomNav activeTab="buy" onOpenBank={() => {}} />
    </div>
  );
}
