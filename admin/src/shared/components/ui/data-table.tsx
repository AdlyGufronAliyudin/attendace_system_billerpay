"use client";

import type { CSSProperties, ReactNode } from "react";
import { useDragScroll } from "@/shared/hooks/use-drag-scroll";

export type DataTableColumn<T> = {
  key: string;
  header: string;
  className?: string;
  width?: number;
  sticky?: "left" | "right";
  stickyOffset?: number;
  render: (row: T, index: number) => ReactNode;
};

function stickyProps<T>(columns: DataTableColumn<T>[], index: number, layer: string) {
  const column = columns[index];
  const style: CSSProperties = column.width ? { width: column.width, minWidth: column.width } : {};
  if (!column.sticky) return { style, className: "" };
  if (column.sticky === "left") {
    style.left = column.stickyOffset ?? 0;
    const edge = columns[index + 1]?.sticky !== "left";
    return { style, className: `sticky ${layer} ${edge ? "border-r border-r-slate-200" : ""}` };
  }
  style.right = column.stickyOffset ?? 0;
  return { style, className: `sticky ${layer} border-l border-l-slate-200` };
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  loadingMessage = "Memuat data...",
  emptyMessage = "Tidak ada data untuk ditampilkan.",
  hoverable = true,
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  loadingMessage?: string;
  emptyMessage?: string;
  hoverable?: boolean;
}) {
  const minWidth = columns.reduce((total, column) => total + (column.width ?? 0), 0) || 760;
  const { dragProps } = useDragScroll<HTMLDivElement>();

  return (
    <div className="h-full max-h-full min-h-0 isolate overflow-hidden rounded-lg border border-slate-200">
      <div
        {...dragProps}
        className="h-full max-h-full min-h-0 overscroll-contain overflow-auto scroll-smooth cursor-grab data-[dragging]:cursor-grabbing"
      >
        <table
          aria-busy={loading}
          style={{ minWidth }}
          className="w-full border-separate border-spacing-0 text-left text-sm"
        >
          <thead className="table-head sticky top-0 z-10">
            <tr>
              {columns.map((column, columnIndex) => {
                const sticky = stickyProps(columns, columnIndex, "z-20");
                return (
                  <th key={column.key} scope="col" style={sticky.style} className={`whitespace-nowrap px-4 py-2.5 text-xs font-semibold ${column.className ?? ""} ${sticky.className}`}>
                    {column.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={columns.length} className="px-4 py-10 text-center text-slate-500">{loadingMessage}</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={columns.length} className="px-4 py-10 text-center text-slate-500">{emptyMessage}</td></tr>
            ) : rows.map((row, index) => (
              <tr key={rowKey(row)} className="group">
                {columns.map((column, columnIndex) => {
                  const sticky = stickyProps(columns, columnIndex, `z-[5] bg-white ${hoverable ? "group-hover:bg-slate-50" : ""}`);
                  return (
                    <td key={column.key} style={sticky.style} className={`border-b border-slate-100 h-11 px-4 py-1.5 text-sm text-slate-700 ${hoverable ? "group-hover:bg-slate-50" : ""} ${column.className ?? ""} ${sticky.className}`}>
                      {column.render(row, index)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
