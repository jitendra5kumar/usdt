"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

export interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextPageSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
  compact?: boolean;
  className?: string;
}

function buildPageWindow(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages: (number | "ellipsis")[] = [1];

  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) {
    pages.push("ellipsis");
  }

  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }

  if (right < total - 1) {
    pages.push("ellipsis");
  }

  pages.push(total);
  return pages;
}

export default function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50],
  itemLabel = "records",
  compact = false,
  className = "",
}: PaginationBarProps) {
  if (totalItems <= 0) {
    return null;
  }

  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);

  const pageTokens = buildPageWindow(safePage, safeTotalPages);

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-bold text-slate-600 ${
        compact ? "pt-3 border-t border-slate-100" : "px-5 py-3.5 border-t border-slate-100 bg-slate-50/40"
      } ${className}`}
    >
      {/* Left: Range Summary & Optional Page Size Selector */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-slate-500 font-semibold">
          Showing{" "}
          <strong className="text-slate-900 font-extrabold">
            {startItem}–{endItem}
          </strong>{" "}
          of{" "}
          <strong className="text-slate-900 font-extrabold">
            {totalItems}
          </strong>{" "}
          {itemLabel}
        </span>

        {onPageSizeChange && !compact && (
          <div className="inline-flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400 font-semibold">
              Rows:
            </span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Rows per page"
              className="h-8 rounded-xl bg-white border border-slate-200 px-2 text-xs font-extrabold text-slate-800 focus:border-orange-500 focus:outline-none cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} / page
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Right: Page Navigation Controls */}
      <div className="flex items-center gap-1 self-end sm:self-auto">
        {!compact && safeTotalPages > 2 && (
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(1)}
            title="First Page"
            className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:border-orange-300 hover:text-orange-600 transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          title="Previous Page"
          className="h-8 px-2.5 rounded-xl bg-white border border-slate-200 inline-flex items-center gap-1 text-slate-700 hover:border-orange-300 hover:text-orange-600 transition-colors disabled:opacity-40 disabled:pointer-events-none"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          {!compact && <span className="hidden md:inline text-[11px]">Prev</span>}
        </button>

        <div className="flex items-center gap-1 mx-0.5">
          {pageTokens.map((token, idx) =>
            token === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                className="w-7 text-center text-slate-400 select-none"
              >
                …
              </span>
            ) : (
              <button
                key={token}
                type="button"
                onClick={() => onPageChange(token)}
                className={`min-w-8 h-8 px-2 rounded-xl text-xs font-extrabold transition-all ${
                  token === safePage
                    ? "bg-gradient-to-r from-[#ff6b00] to-[#ea580c] text-white shadow-sm shadow-orange-500/25"
                    : "bg-white border border-slate-200 text-slate-700 hover:border-orange-300 hover:text-orange-600"
                }`}
              >
                {token}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          disabled={safePage >= safeTotalPages}
          onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          title="Next Page"
          className="h-8 px-2.5 rounded-xl bg-white border border-slate-200 inline-flex items-center gap-1 text-slate-700 hover:border-orange-300 hover:text-orange-600 transition-colors disabled:opacity-40 disabled:pointer-events-none"
        >
          {!compact && <span className="hidden md:inline text-[11px]">Next</span>}
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        {!compact && safeTotalPages > 2 && (
          <button
            type="button"
            disabled={safePage >= safeTotalPages}
            onClick={() => onPageChange(safeTotalPages)}
            title="Last Page"
            className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:border-orange-300 hover:text-orange-600 transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
