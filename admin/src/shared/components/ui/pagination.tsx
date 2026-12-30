import type { ReactNode } from "react";
import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from "lucide-react";

type Props = {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  itemLabel?: string;
  /** Mengganti teks "Menampilkan x–y dari z" (mis. legend kalender). */
  info?: ReactNode;
};

export function Pagination({ page, totalPages, total, limit, onPageChange, onLimitChange, itemLabel = "data", info }: Props) {
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  const button = "inline-flex h-8 w-8 items-center justify-center rounded-lg border text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40";

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const siblingCount = 1;

    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }

    const leftSiblingIndex = Math.max(page - siblingCount, 1);
    const rightSiblingIndex = Math.min(page + siblingCount, totalPages);

    const showLeftDots = leftSiblingIndex > 2;
    const showRightDots = rightSiblingIndex < totalPages - 1;

    if (!showLeftDots && showRightDots) {
      const leftItemCount = 3 + 2 * siblingCount;
      for (let i = 1; i <= leftItemCount; i++) pages.push(i);
      pages.push("...");
      pages.push(totalPages);
    }
    else if (showLeftDots && !showRightDots) {
      const rightItemCount = 3 + 2 * siblingCount;
      pages.push(1);
      pages.push("...");
      for (let i = totalPages - rightItemCount + 1; i <= totalPages; i++) {
        pages.push(i);
      }
    }
    else if (showLeftDots && showRightDots) {
      pages.push(1);
      pages.push("...");
      for (let i = leftSiblingIndex; i <= rightSiblingIndex; i++) {
        pages.push(i);
      }
      pages.push("...");
      pages.push(totalPages);
    }

    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <select
          aria-label="Jumlah data per halaman"
          value={limit}
          onChange={(e) => onLimitChange(Number(e.target.value))}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 outline-none focus:border-brand-400"
        >
          {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        {info ?? <span>Menampilkan {start}–{end} dari {total} {itemLabel}</span>}
      </div>
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <button className={`${button} border-slate-200 bg-white hover:bg-slate-50`} disabled={page <= 1} onClick={() => onPageChange(1)} aria-label="Halaman pertama"><ChevronsLeft size={15}/></button>
        <button className={`${button} border-slate-200 bg-white hover:bg-slate-50`} disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Halaman sebelumnya"><ChevronLeft size={15}/></button>

        {pageNumbers.map((p, index) => {
          if (p === "...") {
            return (
              <span key={`dots-${index}`} className="inline-flex h-8 w-8 items-center justify-center text-sm text-slate-500">
                ...
              </span>
            );
          }

          const isActive = p === page;
          return (
            <button
              key={`page-${p}`}
              onClick={() => onPageChange(p as number)}
              className={`${button} ${
                isActive
                  ? "bg-brand-600 border-brand-600 font-semibold text-white"
                  : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
              }`}
              aria-current={isActive ? "page" : undefined}
            >
              {p}
            </button>
          );
        })}

        <button className={`${button} border-slate-200 bg-white hover:bg-slate-50`} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="Halaman berikutnya"><ChevronRight size={15}/></button>
        <button className={`${button} border-slate-200 bg-white hover:bg-slate-50`} disabled={page >= totalPages} onClick={() => onPageChange(totalPages)} aria-label="Halaman terakhir"><ChevronsRight size={15}/></button>
      </nav>
    </div>
  );
}
