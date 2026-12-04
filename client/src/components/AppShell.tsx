"use client";

import React from "react";
import { usePathname } from "next/navigation";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFullWidthDashboard =
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  if (isFullWidthDashboard) {
    return (
      <div className="w-full min-h-screen bg-[#f8fafc] flex flex-col">
        {children}
      </div>
    );
  }

  return (
    <div className="w-full max-w-[430px] min-h-screen bg-[#f8fafc] relative shadow-[0_0_50px_rgba(15,23,42,0.08)] overflow-x-hidden flex flex-col border-x border-slate-200/80">
      {children}
    </div>
  );
}
