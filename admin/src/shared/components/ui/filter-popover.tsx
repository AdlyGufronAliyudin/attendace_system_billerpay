"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Filter, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";

export function FilterPopover({
  title,
  active,
  onReset,
  width = "w-64",
  children,
}: {
  title: string;
  active: boolean;
  onReset: () => void;
  width?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Button variant="secondary" className="relative size-8 !px-0" aria-label={title} title={title} onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <Filter size={14} />{active && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-brand-600" />}
      </Button>
      {open && (
        <div className={`absolute right-0 top-full z-30 mt-2 ${width} rounded-xl border border-slate-200 bg-white p-4 shadow-xl`}>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-800">{title}</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Tutup filter" className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={15} /></button>
          </div>
          <div className="space-y-3">{children}</div>
          <div className="mt-4 flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={onReset}>Reset</Button>
            <Button size="sm" onClick={() => setOpen(false)}>Terapkan</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export const selectClass = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 outline-none focus:border-brand-500";
export const fieldLabelClass = "mb-1 block text-xs font-medium text-slate-600";
