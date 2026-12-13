"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Gamepad2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  XCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  getGameBadgeClasses,
  useGetBuyOrderByIdQuery,
  useVerifyBuyOrderGatewayMutation,
} from "@/redux/api/orderApi";
import { extractErrorMessage } from "@/services/api";

function InrPaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";
  const shouldVerifyOnce = searchParams.get("verify") === "1";
  const previewOrd = searchParams.get("ord") || "";
  const previewAmt = Number(searchParams.get("amt") || 0);
  const previewRet = Number(searchParams.get("ret") || 0);
  const previewGame = searchParams.get("game") || "";
  const verifiedFromRedirectRef = useRef(false);

  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [toast, setToast] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const showToast = useCallback(
    (text: string, type: "success" | "error" = "success") => {
      setToast({ text, type });
      setTimeout(() => setToast(null), 3500);
    },
    []
  );

  const {
    data: orderRes,
    isLoading,
    error,
    refetch,
  } = useGetBuyOrderByIdQuery(orderId, {
    skip: !orderId,
    refetchOnFocus: false,
    refetchOnReconnect: false,
  });

  const [verifyGateway, { isLoading: isVerifying }] =
    useVerifyBuyOrderGatewayMutation();

  const order = orderRes?.data;

  const triggerVerify = useCallback(
    async (notifyPending = false) => {
      if (!orderId) return;
      try {
        const res = await verifyGateway(orderId).unwrap();
        const status = res.data?.gatewayStatus;
        if (status === "COMPLETED" || res.data?.order?.status === "Completed") {
          showToast(
            res.message || "Payment verified & credited to your wallet!",
            "success"
          );
        } else if (notifyPending) {
          showToast(
            res.message || "Payment is still confirming with gateway...",
            "success"
          );
        }
      } catch (err) {
        if (notifyPending) {
          showToast(
            extractErrorMessage(err, "Could not check gateway status yet"),
            "error"
          );
        }
      }
    },
    [orderId, showToast, verifyGateway]
  );

  // Listen for one-time iframe callback postMessage after payment redirect (/payment-callback)
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (
        event.data &&
        typeof event.data === "object" &&
        event.data.type === "RYNPP_PAYMENT_CALLBACK"
      ) {
        triggerVerify(true);
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [triggerVerify]);

  // One-time verification ONLY when redirected back from /payment-callback (?verify=1)
  useEffect(() => {
    if (
      !shouldVerifyOnce ||
      !orderId ||
      verifiedFromRedirectRef.current
    ) {
      return;
    }
    verifiedFromRedirectRef.current = true;
    triggerVerify(true);
  }, [orderId, shouldVerifyOnce, triggerVerify]);

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 font-sans">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-extrabold w-[92%] max-w-[395px] ${
              toast.type === "success"
                ? "bg-white border-emerald-200 text-emerald-700"
                : "bg-white border-rose-200 text-rose-600"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Sticky Header */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-3.5 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => router.push("/buy")}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-600 flex items-center justify-center shrink-0 active:scale-95 transition-all"
            aria-label="Back to Buy"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <Image
              src="/logo.jpg"
              alt="YayaPay"
              width={32}
              height={32}
              className="w-8 h-8 rounded-xl object-cover shadow-xs shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-[15px] font-extrabold text-slate-900 truncate">
                  YayaPay Checkout
                </h1>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              </div>
              <p className="text-[10.5px] font-mono text-slate-400 truncate">
                {order?.orderNumber || previewOrd || "Preparing order..."}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {order?.status === "Confirming" && order?.paymentUrl && (
            <button
              type="button"
              disabled={isVerifying}
              onClick={() => triggerVerify(true)}
              className="h-8 px-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold inline-flex items-center gap-1 hover:bg-emerald-100 transition-colors disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3 h-3 ${isVerifying ? "animate-spin" : ""}`}
              />
              <span>Check Status</span>
            </button>
          )}

          {order?.paymentUrl && order.status === "Confirming" && (
            <a
              href={order.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-2.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 text-[11px] font-extrabold inline-flex items-center gap-1 hover:bg-orange-100 transition-colors"
              title="Open payment page directly in browser / UPI app"
            >
              <span>Open</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Order Summary Strip (renders immediately at 0ms using preview query params while fetching) */}
      {(order || previewAmt > 0) && (
        <div className="bg-white border-b border-slate-100 px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            {(order?.gameName || previewGame) && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10.5px] font-extrabold ${getGameBadgeClasses(
                  order?.gameName || previewGame
                )}`}
              >
                <Gamepad2 className="w-3 h-3" />
                <span>{order?.gameName || previewGame}</span>
              </span>
            )}
            <span className="font-bold text-slate-600">
              Pay{" "}
              <strong className="text-slate-900 font-black">
                ₹{(order?.amount ?? previewAmt).toLocaleString("en-IN")}
              </strong>
            </span>
          </div>

          <div className="text-right">
            <span className="text-[11px] text-slate-500 font-semibold">
              You Get:{" "}
            </span>
            <span className="font-black text-emerald-600">
              ₹{(order?.totalReturn ?? previewRet).toLocaleString("en-IN")}
            </span>
          </div>
        </div>
      )}

      {/* Main Content / Iframe Container */}
      <div className="flex-1 flex flex-col p-3">
        {!orderId ? (
          <div className="flex-1 rounded-3xl bg-white border border-slate-100 p-8 flex flex-col items-center justify-center text-center gap-3">
            <AlertCircle className="w-10 h-10 text-rose-500" />
            <p className="text-sm font-extrabold text-slate-800">
              Missing Order Reference
            </p>
            <Link
              href="/buy"
              className="px-4 py-2.5 rounded-xl bg-orange-500 text-white text-xs font-extrabold"
            >
              Return to Buy Page
            </Link>
          </div>
        ) : isLoading ? (
          <div className="flex-1 rounded-3xl bg-white border border-slate-100 p-10 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
            <p className="text-xs font-bold text-slate-500">
              Connecting to secure payment gateway...
            </p>
          </div>
        ) : error || !order ? (
          <div className="flex-1 rounded-3xl bg-white border border-rose-100 p-8 flex flex-col items-center justify-center text-center gap-3">
            <AlertCircle className="w-10 h-10 text-rose-500" />
            <p className="text-sm font-extrabold text-slate-800">
              {extractErrorMessage(error, "Could not load payment order")}
            </p>
            <Link
              href="/buy"
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-extrabold"
            >
              Back to Buy Page
            </Link>
          </div>
        ) : order.status === "Completed" ? (
          <div className="flex-1 rounded-3xl bg-white border border-emerald-200 p-8 flex flex-col items-center justify-center text-center gap-4 shadow-sm">
            <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900">
                Payment Completed!
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                <strong className="text-emerald-600 font-extrabold">
                  ₹{order.totalReturn.toLocaleString("en-IN")}
                </strong>{" "}
                (including +₹{order.income.toLocaleString("en-IN")} bonus) has
                been credited to your TCoin wallet.
              </p>
            </div>
            <div className="flex items-center gap-2.5 w-full max-w-xs pt-2">
              <Link
                href="/buy"
                className="flex-1 h-11 rounded-2xl bg-slate-100 text-slate-700 text-xs font-extrabold flex items-center justify-center"
              >
                Buy More
              </Link>
              <Link
                href="/my"
                className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold flex items-center justify-center shadow-md"
              >
                View Wallet
              </Link>
            </div>
          </div>
        ) : order.status === "Cancel" ? (
          <div className="flex-1 rounded-3xl bg-white border border-rose-200 p-8 flex flex-col items-center justify-center text-center gap-3">
            <XCircle className="w-12 h-12 text-rose-500" />
            <h2 className="text-lg font-black text-slate-900">
              Order Cancelled
            </h2>
            <p className="text-xs text-slate-500 max-w-xs">
              {order.gatewayError ||
                "This order is no longer active. Start a new order from the Buy page."}
            </p>
            <Link
              href="/buy"
              className="mt-2 px-5 py-2.5 rounded-2xl bg-orange-500 text-white text-xs font-extrabold"
            >
              Start New Order
            </Link>
          </div>
        ) : !order.paymentUrl ? (
          <div className="flex-1 rounded-3xl bg-white border border-slate-100 p-10 flex flex-col items-center justify-center text-center gap-3">
            <AlertCircle className="w-9 h-9 text-amber-500" />
            <h2 className="text-sm font-extrabold text-slate-800">
              Payment Link Still Preparing
            </h2>
            <p className="text-xs text-slate-500 max-w-xs">
              Tap below to load your UPI payment link once ready.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-1 px-4 py-2.5 rounded-xl bg-orange-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Load Payment Link</span>
            </button>
          </div>
        ) : (
          <div className="relative flex-1 flex flex-col rounded-3xl bg-white border border-slate-200/80 shadow-[0_8px_28px_rgba(15,23,42,0.05)] overflow-hidden min-h-[76vh]">
            {!iframeLoaded && (
              <div className="absolute inset-0 z-10 bg-white flex flex-col items-center justify-center gap-2.5">
                <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
                <p className="text-xs font-bold text-slate-500">
                  Loading UPI Payment Frame...
                </p>
              </div>
            )}

            <iframe
              src={order.paymentUrl}
              title={`Payment ${order.orderNumber}`}
              onLoad={() => setIframeLoaded(true)}
              allow="payment *; clipboard-read; clipboard-write"
              className="w-full flex-1 min-h-[76vh] border-0 bg-white"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function InrPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#f8fafc] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        </div>
      }
    >
      <InrPaymentContent />
    </Suspense>
  );
}
