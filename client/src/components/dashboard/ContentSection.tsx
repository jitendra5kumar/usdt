"use client";

import React, { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Megaphone,
  BookOpen,
  Search,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import PaginationBar from "./PaginationBar";
import {
  useCreateAdminArticleMutation,
  useCreateAdminMessageMutation,
  useDeleteAdminArticleMutation,
  useDeleteAdminMessageMutation,
  useGetAdminArticlesQuery,
  useGetAdminMessagesQuery,
  useUpdateAdminArticleMutation,
  useUpdateAdminMessageMutation,
  type AdminArticleItem,
  type AdminMessageItem,
} from "@/redux/api/adminApi";
import { extractErrorMessage } from "@/services/api";

interface ContentSectionProps {
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function ContentSection({ onNotify }: ContentSectionProps) {
  const [subTab, setSubTab] = useState<"messages" | "articles">("messages");
  const [search, setSearch] = useState("");
  const [msgPage, setMsgPage] = useState(1);
  const [msgPageSize, setMsgPageSize] = useState(6);
  const [artPage, setArtPage] = useState(1);
  const [artPageSize, setArtPageSize] = useState(6);

  // Broadcast Messages
  const { data: msgRes, isLoading: isLoadingMsgs } = useGetAdminMessagesQuery({
    search,
    page: msgPage,
    limit: msgPageSize,
  });
  const [createMsg, { isLoading: isSavingMsg }] = useCreateAdminMessageMutation();
  const [updateMsg] = useUpdateAdminMessageMutation();
  const [deleteMsg] = useDeleteAdminMessageMutation();

  const [isMsgModalOpen, setIsMsgModalOpen] = useState(false);
  const [editingMsg, setEditingMsg] = useState<AdminMessageItem | null>(null);
  const [msgTitle, setMsgTitle] = useState("");
  const [msgTag, setMsgTag] = useState("Announcement");
  const [msgIcon, setMsgIcon] = useState<"megaphone" | "sparkles">("megaphone");
  const [msgContent, setMsgContent] = useState("");
  const [msgActive, setMsgActive] = useState(true);

  // Articles
  const { data: artRes, isLoading: isLoadingArts } = useGetAdminArticlesQuery({
    search,
    page: artPage,
    limit: artPageSize,
  });
  const [createArt, { isLoading: isSavingArt }] = useCreateAdminArticleMutation();
  const [updateArt] = useUpdateAdminArticleMutation();
  const [deleteArt] = useDeleteAdminArticleMutation();

  const [isArtModalOpen, setIsArtModalOpen] = useState(false);
  const [editingArt, setEditingArt] = useState<AdminArticleItem | null>(null);
  const [artTitle, setArtTitle] = useState("");
  const [artSlug, setArtSlug] = useState("");
  const [artBadge, setArtBadge] = useState("Guide");
  const [artReadTime, setArtReadTime] = useState("3 min read");
  const [artDesc, setArtDesc] = useState("");
  const [artHeading, setArtHeading] = useState("");
  const [artSecTitle, setArtSecTitle] = useState("");
  const [artSecBody, setArtSecBody] = useState("");

  const messages = msgRes?.data ?? [];
  const msgMeta = msgRes?.meta;
  const articles = artRes?.data ?? [];
  const artMeta = artRes?.meta;

  const openNewMsg = () => {
    setEditingMsg(null);
    setMsgTitle("");
    setMsgTag("Announcement");
    setMsgIcon("megaphone");
    setMsgContent("");
    setMsgActive(true);
    setIsMsgModalOpen(true);
  };

  const openEditMsg = (m: AdminMessageItem) => {
    setEditingMsg(m);
    setMsgTitle(m.title);
    setMsgTag(m.tag);
    setMsgIcon(m.iconType);
    setMsgContent(m.content);
    setMsgActive(m.isActive);
    setIsMsgModalOpen(true);
  };

  const handleSaveMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgTitle.trim() || !msgContent.trim()) {
      onNotify("Title and message content are required", "error");
      return;
    }

    try {
      if (editingMsg) {
        await updateMsg({
          id: editingMsg._id,
          title: msgTitle.trim(),
          tag: msgTag.trim() || "Announcement",
          iconType: msgIcon,
          content: msgContent.trim(),
          isActive: msgActive,
        }).unwrap();
        onNotify("Broadcast message updated");
      } else {
        await createMsg({
          title: msgTitle.trim(),
          tag: msgTag.trim() || "Announcement",
          iconType: msgIcon,
          content: msgContent.trim(),
          isActive: msgActive,
        }).unwrap();
        onNotify("Broadcast message published!");
      }
      setIsMsgModalOpen(false);
    } catch (err) {
      onNotify(extractErrorMessage(err, "Failed to save message"), "error");
    }
  };

  const openNewArt = () => {
    setEditingArt(null);
    setArtTitle("");
    setArtSlug("");
    setArtBadge("Official Guide");
    setArtReadTime("3 min read");
    setArtDesc("");
    setArtHeading("");
    setArtSecTitle("1. Key Overview");
    setArtSecBody("");
    setIsArtModalOpen(true);
  };

  const openEditArt = (a: AdminArticleItem) => {
    setEditingArt(a);
    setArtTitle(a.title);
    setArtSlug(a.slug);
    setArtBadge(a.badge);
    setArtReadTime(a.readTime);
    setArtDesc(a.description);
    setArtHeading(a.content.heading);
    setArtSecTitle(a.content.sections[0]?.title || "1. Overview");
    setArtSecBody(a.content.sections[0]?.body || "");
    setIsArtModalOpen(true);
  };

  const handleSaveArt = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug =
      artSlug.trim() ||
      artTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    if (!artTitle.trim() || !artDesc.trim() || !artSecBody.trim()) {
      onNotify("Please fill in title, summary, and section body", "error");
      return;
    }

    const payload = {
      slug: cleanSlug,
      readTime: artReadTime.trim() || "3 min read",
      badge: artBadge.trim() || "Guide",
      title: artTitle.trim(),
      description: artDesc.trim(),
      bannerBg:
        editingArt?.bannerBg || "from-[#ff7a18] via-[#f97316] to-[#ea580c]",
      iconKey: editingArt?.iconKey || ("briefcase" as const),
      content: {
        heading: artHeading.trim() || artTitle.trim(),
        sections: editingArt
          ? [
              { title: artSecTitle.trim(), body: artSecBody.trim() },
              ...editingArt.content.sections.slice(1),
            ]
          : [{ title: artSecTitle.trim(), body: artSecBody.trim() }],
        tips: editingArt?.content.tips || [],
      },
      sortOrder: editingArt?.sortOrder ?? (artMeta?.total ?? articles.length) + 1,
      isActive: true,
    };

    try {
      if (editingArt) {
        await updateArt({ id: editingArt._id, ...payload }).unwrap();
        onNotify("Guide updated");
      } else {
        await createArt(payload).unwrap();
        onNotify("New Learn & Earn guide published!");
      }
      setIsArtModalOpen(false);
    } catch (err) {
      onNotify(extractErrorMessage(err, "Failed to save guide"), "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-white border border-slate-200/70 p-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="p-1 rounded-2xl bg-slate-100 inline-flex items-center gap-1 self-start">
          <button
            type="button"
            onClick={() => setSubTab("messages")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
              subTab === "messages"
                ? "bg-orange-500 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>
              Broadcast Messages ({msgMeta?.total ?? messages.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("articles")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
              subTab === "articles"
                ? "bg-orange-500 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>
              Learn & Earn Guides ({artMeta?.total ?? articles.length})
            </span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex items-center w-full sm:w-64 h-10 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 focus-within:bg-white focus-within:border-orange-500 transition-all">
            <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setMsgPage(1);
                setArtPage(1);
              }}
              placeholder={
                subTab === "messages"
                  ? "Search broadcast title, tag..."
                  : "Search guide title, slug..."
              }
              className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={subTab === "messages" ? openNewMsg : openNewArt}
            className="h-10 px-4 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>
              {subTab === "messages" ? "Publish Broadcast" : "New Guide"}
            </span>
          </button>
        </div>
      </div>

      {subTab === "messages" ? (
        isLoadingMsgs ? (
          <div className="rounded-3xl bg-white border border-slate-200/70 p-12 text-center text-xs font-semibold text-slate-400">
            Loading broadcast messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-200/70 p-12 text-center text-xs font-semibold text-slate-400">
            No broadcast messages match your search.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {messages.map((m) => (
                <div
                  key={m._id}
                  className="rounded-3xl bg-white border border-slate-200/70 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-orange-50 text-orange-600 text-[10px] font-extrabold uppercase">
                        {m.tag}
                      </span>
                      <span
                        className={`text-[10.5px] font-bold ${
                          m.isActive ? "text-emerald-600" : "text-slate-400"
                        }`}
                      >
                        {m.isActive ? "● Live" : "Hidden"}
                      </span>
                    </div>
                    <h4 className="text-[15px] font-extrabold text-slate-900 mt-2">
                      {m.title}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                      {m.content}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
                    <span>
                      {new Date(m.publishedAt || m.createdAt).toLocaleDateString(
                        "en-IN"
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditMsg(m)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 hover:text-orange-600 text-slate-700 font-bold inline-flex items-center gap-1"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteMsg(m._id);
                          if (messages.length === 1 && msgPage > 1) {
                            setMsgPage((p) => Math.max(1, p - 1));
                          }
                          onNotify("Broadcast deleted");
                        }}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-3xl bg-white border border-slate-200/70 shadow-[0_4px_20px_rgba(15,23,42,0.03)] overflow-hidden">
              <PaginationBar
                page={msgMeta?.page ?? msgPage}
                totalPages={msgMeta?.totalPages ?? 1}
                totalItems={msgMeta?.total ?? messages.length}
                pageSize={msgPageSize}
                pageSizeOptions={[6, 10, 20]}
                onPageChange={setMsgPage}
                onPageSizeChange={(next) => {
                  setMsgPageSize(next);
                  setMsgPage(1);
                }}
                itemLabel="messages"
                className="border-t-0"
              />
            </div>
          </div>
        )
      ) : isLoadingArts ? (
        <div className="rounded-3xl bg-white border border-slate-200/70 p-12 text-center text-xs font-semibold text-slate-400">
          Loading Learn & Earn guides...
        </div>
      ) : articles.length === 0 ? (
        <div className="rounded-3xl bg-white border border-slate-200/70 p-12 text-center text-xs font-semibold text-slate-400">
          No Learn & Earn guides match your search.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {articles.map((a) => (
              <div
                key={a._id}
                className="rounded-3xl bg-white border border-slate-200/70 p-5 shadow-[0_6px_24px_rgba(15,23,42,0.03)] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-md bg-orange-50 text-orange-600 text-[10px] font-extrabold uppercase">
                      {a.badge}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      {a.readTime}
                    </span>
                  </div>
                  <h4 className="text-[15px] font-extrabold text-slate-900 mt-2">
                    {a.title}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed mt-1">
                    {a.description}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
                  <span className="font-mono">/{a.slug}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditArt(a)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 hover:text-orange-600 text-slate-700 font-bold inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteArt(a._id);
                        if (articles.length === 1 && artPage > 1) {
                          setArtPage((p) => Math.max(1, p - 1));
                        }
                        onNotify("Article deleted");
                      }}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-3xl bg-white border border-slate-200/70 shadow-[0_4px_20px_rgba(15,23,42,0.03)] overflow-hidden">
            <PaginationBar
              page={artMeta?.page ?? artPage}
              totalPages={artMeta?.totalPages ?? 1}
              totalItems={artMeta?.total ?? articles.length}
              pageSize={artPageSize}
              pageSizeOptions={[6, 10, 20]}
              onPageChange={setArtPage}
              onPageSizeChange={(next) => {
                setArtPageSize(next);
                setArtPage(1);
              }}
              itemLabel="guides"
              className="border-t-0"
            />
          </div>
        </div>
      )}

      {/* Broadcast Modal */}
      <AnimatePresence>
        {isMsgModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMsgModalOpen(false)}
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-lg font-extrabold text-slate-900">
                  {editingMsg ? "Edit Broadcast" : "New Broadcast Message"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsMsgModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveMsg} className="mt-4 space-y-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={msgTitle}
                    onChange={(e) => setMsgTitle(e.target.value)}
                    placeholder="Announcement headline"
                    className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Tag
                    </label>
                    <input
                      type="text"
                      value={msgTag}
                      onChange={(e) => setMsgTag(e.target.value)}
                      className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Icon Style
                    </label>
                    <select
                      value={msgIcon}
                      onChange={(e) =>
                        setMsgIcon(e.target.value as "megaphone" | "sparkles")
                      }
                      className="w-full h-11 rounded-2xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900"
                    >
                      <option value="megaphone">Megaphone</option>
                      <option value="sparkles">Sparkles</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Content
                  </label>
                  <textarea
                    rows={4}
                    value={msgContent}
                    onChange={(e) => setMsgContent(e.target.value)}
                    placeholder="Write announcement details..."
                    className="w-full rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={msgActive}
                    onChange={(e) => setMsgActive(e.target.checked)}
                    className="accent-orange-500 w-4 h-4"
                  />
                  <span>Active & visible to users</span>
                </label>
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsMsgModalOpen(false)}
                    className="flex-1 h-11 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingMsg}
                    className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold shadow-md"
                  >
                    Save Broadcast
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Article Modal */}
      <AnimatePresence>
        {isArtModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsArtModalOpen(false)}
              className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative z-10 w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-lg font-extrabold text-slate-900">
                  {editingArt ? "Edit Guide" : "New Learn & Earn Guide"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsArtModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveArt} className="mt-4 space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Guide Title
                  </label>
                  <input
                    type="text"
                    value={artTitle}
                    onChange={(e) => setArtTitle(e.target.value)}
                    className="w-full h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Slug
                    </label>
                    <input
                      type="text"
                      value={artSlug}
                      onChange={(e) => setArtSlug(e.target.value)}
                      placeholder="auto-slug"
                      className="w-full h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs font-mono text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Badge
                    </label>
                    <input
                      type="text"
                      value={artBadge}
                      onChange={(e) => setArtBadge(e.target.value)}
                      className="w-full h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Read Time
                    </label>
                    <input
                      type="text"
                      value={artReadTime}
                      onChange={(e) => setArtReadTime(e.target.value)}
                      className="w-full h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Short Card Description
                  </label>
                  <input
                    type="text"
                    value={artDesc}
                    onChange={(e) => setArtDesc(e.target.value)}
                    className="w-full h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Article Sub-Heading
                  </label>
                  <input
                    type="text"
                    value={artHeading}
                    onChange={(e) => setArtHeading(e.target.value)}
                    className="w-full h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Primary Section Title & Body
                  </label>
                  <input
                    type="text"
                    value={artSecTitle}
                    onChange={(e) => setArtSecTitle(e.target.value)}
                    className="w-full h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900 mb-2"
                  />
                  <textarea
                    rows={3}
                    value={artSecBody}
                    onChange={(e) => setArtSecBody(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs font-medium text-slate-900"
                  />
                </div>
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsArtModalOpen(false)}
                    className="flex-1 h-11 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingArt}
                    className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white text-xs font-extrabold shadow-md"
                  >
                    Save Guide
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
