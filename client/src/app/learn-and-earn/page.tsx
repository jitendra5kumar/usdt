"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  X,
  Clock,
  CheckCircle,
  Briefcase,
  Users,
  ShieldAlert,
  HelpCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useGetArticlesQuery,
  type ArticleGuideItem,
} from "@/redux/api/contentApi";

const renderArticleIcon = (iconKey: ArticleGuideItem["iconKey"]) => {
  if (iconKey === "users") return <Users className="w-10 h-10 text-white" />;
  if (iconKey === "shield-alert")
    return <ShieldAlert className="w-10 h-10 text-white" />;
  if (iconKey === "pending-badge") {
    return (
      <div className="px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-sm -rotate-3 shadow-md flex items-center gap-1.5">
        <HelpCircle className="w-4 h-4" />
        <span>PENDING</span>
      </div>
    );
  }
  return <Briefcase className="w-10 h-10 text-white" />;
};

export default function LearnAndEarnPage() {
  const router = useRouter();
  const { data: articlesRes, isLoading } = useGetArticlesQuery();
  const [selectedArticle, setSelectedArticle] =
    useState<ArticleGuideItem | null>(null);

  const articles = articlesRes?.data ?? [];

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-screen bg-[#f8fafc] text-slate-900 pb-12 select-none font-sans overflow-x-hidden">
      {/* Top Header */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 py-3.5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-600 flex items-center justify-center active:scale-95 transition-all"
          aria-label="Go Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-[18px] font-extrabold text-slate-900 tracking-tight leading-tight">
            Learn & Earn
          </h1>
          <p className="text-[11px] text-slate-500 font-medium">
            Official guides, tips & commission tutorials
          </p>
        </div>
      </div>

      {/* Main Content: Article Cards */}
      <div className="px-4 py-4 space-y-4">
        {isLoading ? (
          <div className="text-center py-12 text-sm font-semibold text-slate-400">
            Loading guides...
          </div>
        ) : (
          articles.map((article, idx) => (
            <motion.div
              key={article._id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.07, duration: 0.28 }}
              onClick={() => setSelectedArticle(article)}
              className="rounded-3xl bg-white border border-slate-100 overflow-hidden shadow-[0_8px_28px_rgba(15,23,42,0.05)] hover:border-orange-200 transition-all cursor-pointer group"
            >
              {/* Top Gradient Preview Banner */}
              <div
                className={`relative w-full h-32 bg-gradient-to-br ${article.bannerBg} flex items-center justify-center overflow-hidden`}
              >
                <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 pointer-events-none" />

                <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-[10.5px] font-bold text-white">
                  {article.badge}
                </div>

                <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-white text-slate-800 text-[11px] font-bold shadow-xs">
                  {article.readTime}
                </div>

                <div className="transform group-hover:scale-105 transition-transform duration-300">
                  {renderArticleIcon(article.iconKey)}
                </div>
              </div>

              {/* Bottom Content Area */}
              <div className="p-5 space-y-2">
                <h3 className="text-[16.5px] font-extrabold text-slate-900 tracking-tight leading-snug group-hover:text-orange-600 transition-colors">
                  {article.title}
                </h3>
                <p className="text-[13px] text-slate-500 font-medium leading-relaxed">
                  {article.description}
                </p>
                <div className="pt-1 inline-flex items-center gap-1.5 text-orange-600 text-[13px] font-extrabold group-hover:translate-x-0.5 transition-all">
                  <span>Read Guide</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Full Article Modal / Drawer */}
      <AnimatePresence>
        {selectedArticle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setSelectedArticle(null)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] max-h-[85vh] bg-white border-t sm:border border-slate-100 rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                <div className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200/70 text-[11px] font-extrabold text-orange-600 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{selectedArticle.readTime}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-orange-50 hover:text-orange-600 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4">
                <div>
                  <h2 className="text-[20px] font-extrabold text-slate-900 tracking-tight leading-snug">
                    {selectedArticle.title}
                  </h2>
                  <p className="text-[13px] text-orange-600 font-bold mt-1">
                    {selectedArticle.content.heading}
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  {selectedArticle.content.sections.map((section, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-100"
                    >
                      <h4 className="text-[14px] font-extrabold text-slate-900 mb-1">
                        {section.title}
                      </h4>
                      <p className="text-[12.5px] text-slate-600 leading-relaxed">
                        {section.body}
                      </p>
                    </div>
                  ))}
                </div>

                {selectedArticle.content.tips &&
                  selectedArticle.content.tips.length > 0 && (
                    <div className="p-4 rounded-2xl bg-orange-50/80 border border-orange-200/70 space-y-2">
                      <div className="text-[12.5px] font-extrabold text-orange-700 flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-orange-500" />
                        <span>Pro Tips</span>
                      </div>
                      <ul className="space-y-1.5 pl-1">
                        {selectedArticle.content.tips.map((tip, idx) => (
                          <li
                            key={idx}
                            className="text-[12px] text-slate-700 font-medium flex items-start gap-1.5 leading-snug"
                          >
                            <span className="text-orange-500 font-black">•</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>

              <div className="p-4 border-t border-slate-100 bg-white">
                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  className="w-full py-3.5 rounded-2xl font-extrabold text-white bg-gradient-to-r from-[#ff6b00] to-[#ea580c] shadow-[0_8px_20px_rgba(249,115,22,0.3)] active:scale-98 transition-all"
                >
                  Got It
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
