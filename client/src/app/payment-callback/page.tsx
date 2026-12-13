"use client";

import React, { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";

function PaymentCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isInsideIframe = window.self !== window.top;
    if (isInsideIframe) {
      window.parent.postMessage(
        {
          type: "RYNPP_PAYMENT_CALLBACK",
          orderId,
        },
        "*"
      );
      return;
    }

    const timer = setTimeout(() => {
      if (orderId) {
        router.replace(`/inr-payment?orderId=${encodeURIComponent(orderId)}&verify=1`);
      } else {
        router.replace("/history?type=INR");
      }
    }, 900);

    return () => clearTimeout(timer);
  }, [orderId, router]);

  return (
    <div className="min-h-[60vh] w-full flex flex-col items-center justify-center p-6 text-center bg-white">
      <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
        <CheckCircle2 className="w-7 h-7" />
      </div>
      <h2 className="text-base font-extrabold text-slate-900">
        Payment Redirect Received
      </h2>
      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-500" />
        <span>Verifying your payment status...</span>
      </p>
    </div>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[50vh] flex items-center justify-center text-xs font-bold text-slate-400">
          Verifying payment...
        </div>
      }
    >
      <PaymentCallbackInner />
    </Suspense>
  );
}
