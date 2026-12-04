"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Megaphone, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useGetMessagesQuery } from "@/redux/api/contentApi";

const formatBroadcastDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return iso;
  }
};

export default function MessagesPage() {
  const router = useRouter();
  const { data: messagesRes, isLoading } = useGetMessagesQuery({
    page: 1,
    limit: 20,
  });

  const messages = messagesRes?.data ?? [];

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 select-none font-sans overflow-x-hidden pb-10">
      {/* Top Header */}
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-30">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-600 flex items-center justify-center active:scale-95 transition-all"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[18px] font-extrabold text-slate-900 tracking-tight">
          Broadcast Messages
        </h1>
      </div>

      {/* Messages List Area */}
      <div className="px-4 pt-4 space-y-3.5">
        {isLoading ? (
          <div className="text-center py-12 text-sm font-semibold text-slate-400">
            Loading announcements...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 text-sm font-semibold text-slate-400">
            No broadcast messages right now.
          </div>
        ) : (
          messages.map((msg, index) => (
            <motion.div
              key={msg._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="rounded-3xl bg-white border border-slate-100 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                    {msg.iconType === "sparkles" ? (
                      <Sparkles className="w-5 h-5" />
                    ) : (
                      <Megaphone className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-md bg-orange-50 text-orange-600 text-[10px] font-extrabold uppercase tracking-wider mb-0.5">
                      {msg.tag}
                    </span>
                    <h3 className="text-[15px] font-extrabold text-slate-900 leading-snug">
                      {msg.title}
                    </h3>
                  </div>
                </div>
              </div>

              <p className="text-[13px] text-slate-600 font-medium leading-relaxed mt-3">
                {msg.content}
              </p>

              <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] font-semibold text-slate-400">
                {formatBroadcastDate(msg.publishedAt || msg.createdAt)}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
