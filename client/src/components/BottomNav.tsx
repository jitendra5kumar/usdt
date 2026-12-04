"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Home, ShoppingBag, Plus, Users, UserCircle2 } from "lucide-react";
import { motion } from "framer-motion";

interface BottomNavProps {
  activeTab?: "home" | "buy" | "bank" | "team" | "my";
  onTabChange?: (tab: "home" | "buy" | "bank" | "team" | "my") => void;
  onOpenBank?: () => void;
}

export default function BottomNav({
  activeTab = "home",
  onTabChange,
  onOpenBank,
}: BottomNavProps) {
  const router = useRouter();

  const handleTabClick = (tab: "home" | "buy" | "bank" | "team" | "my") => {
    if (onTabChange) {
      onTabChange(tab);
    }
    if (tab === "home") {
      router.push("/home");
    } else if (tab === "buy") {
      router.push("/buy");
    } else if (tab === "bank") {
      router.push("/bank");
    } else if (tab === "team") {
      router.push("/team");
    } else if (tab === "my") {
      router.push("/my");
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 max-w-[430px] mx-auto z-40 px-3 pb-3 pt-1 pointer-events-none select-none">
      <div className="pointer-events-auto bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-3xl shadow-[0_8px_30px_rgba(15,23,42,0.1)] px-2 py-2 flex items-center justify-between relative">
        {/* Home */}
        <button
          type="button"
          onClick={() => handleTabClick("home")}
          className="flex flex-col items-center justify-center flex-1 py-1 relative group transition-all"
        >
          <div
            className={`px-3.5 py-1 rounded-2xl transition-all flex items-center justify-center ${
              activeTab === "home"
                ? "bg-orange-50 text-orange-600"
                : "text-slate-400 group-hover:text-slate-700"
            }`}
          >
            <Home className="w-5 h-5 stroke-[2.2]" />
          </div>
          <span
            className={`text-[10.5px] mt-0.5 tracking-tight transition-colors ${
              activeTab === "home" ? "font-bold text-orange-600" : "font-medium text-slate-500"
            }`}
          >
            Home
          </span>
        </button>

        {/* Buy */}
        <button
          type="button"
          onClick={() => handleTabClick("buy")}
          className="flex flex-col items-center justify-center flex-1 py-1 relative group transition-all"
        >
          <div
            className={`px-3.5 py-1 rounded-2xl transition-all flex items-center justify-center ${
              activeTab === "buy"
                ? "bg-orange-50 text-orange-600"
                : "text-slate-400 group-hover:text-slate-700"
            }`}
          >
            <ShoppingBag className="w-5 h-5 stroke-[2.2]" />
          </div>
          <span
            className={`text-[10.5px] mt-0.5 tracking-tight transition-colors ${
              activeTab === "buy" ? "font-bold text-orange-600" : "font-medium text-slate-500"
            }`}
          >
            Buy
          </span>
        </button>

        {/* Bank - Center Floating Orange Squircle Action Button */}
        <div className="flex flex-col items-center justify-center flex-1 -mt-7 relative">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.05 }}
            onClick={() => {
              handleTabClick("bank");
              onOpenBank?.();
            }}
            className="w-13 h-13 rounded-2xl rotate-45 bg-gradient-to-br from-[#ff7a18] via-[#f97316] to-[#ea580c] shadow-[0_10px_25px_rgba(249,115,22,0.42)] flex items-center justify-center border-4 border-white active:brightness-95"
            aria-label="Bank Action"
          >
            <Plus className="w-6 h-6 text-white stroke-[2.8] -rotate-45" />
          </motion.button>
          <span
            className={`text-[10.5px] mt-2 tracking-tight ${
              activeTab === "bank" ? "font-extrabold text-orange-600" : "font-bold text-slate-600"
            }`}
          >
            Bank
          </span>
        </div>

        {/* Team */}
        <button
          type="button"
          onClick={() => handleTabClick("team")}
          className="flex flex-col items-center justify-center flex-1 py-1 relative group transition-all"
        >
          <div
            className={`px-3.5 py-1 rounded-2xl transition-all flex items-center justify-center ${
              activeTab === "team"
                ? "bg-orange-50 text-orange-600"
                : "text-slate-400 group-hover:text-slate-700"
            }`}
          >
            <Users className="w-5 h-5 stroke-[2.2]" />
          </div>
          <span
            className={`text-[10.5px] mt-0.5 tracking-tight transition-colors ${
              activeTab === "team" ? "font-bold text-orange-600" : "font-medium text-slate-500"
            }`}
          >
            Team
          </span>
        </button>

        {/* My */}
        <button
          type="button"
          onClick={() => handleTabClick("my")}
          className="flex flex-col items-center justify-center flex-1 py-1 relative group transition-all"
        >
          <div
            className={`px-3.5 py-1 rounded-2xl transition-all flex items-center justify-center ${
              activeTab === "my"
                ? "bg-orange-50 text-orange-600"
                : "text-slate-400 group-hover:text-slate-700"
            }`}
          >
            <UserCircle2 className="w-5 h-5 stroke-[2.2]" />
          </div>
          <span
            className={`text-[10.5px] mt-0.5 tracking-tight transition-colors ${
              activeTab === "my" ? "font-bold text-orange-600" : "font-medium text-slate-500"
            }`}
          >
            Profile
          </span>
        </button>
      </div>
    </div>
  );
}
