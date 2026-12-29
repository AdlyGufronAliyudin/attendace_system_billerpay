"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { monthLabel, shiftMonth } from "@/shared/lib/dates";

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

type Props = {
  month: string;
  today: string;
  onChange: (month: string) => void;
  /** Batas bulan yang boleh dipilih (format "yyyy-MM"). */
  min?: string;
  max?: string;
};

const inRange = (value: string, min?: string, max?: string) => (!min || value >= min) && (!max || value <= max);
/** Tombol "Desember 2026 ▾" yang membuka pemilih bulan + tahun. */
function MonthPicker({ month, today, onChange, min, max }: Props) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(() => Number(month.slice(0, 4)));
  const minYear = min ? Number(min.slice(0, 4)) : MIN_YEAR;
  const maxYear = max ? Number(max.slice(0, 4)) : MAX_YEAR;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selectedYear = Number(month.slice(0, 4));
  const selectedIndex = Number(month.slice(5, 7)) - 1;
  const currentYear = Number(today.slice(0, 4));
  const currentIndex = Number(today.slice(5, 7)) - 1;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggle() {
    if (!open) setYear(selectedYear);
    setOpen((value) => !value);
  }

  function pick(index: number) {
    onChange(`${year}-${String(index + 1).padStart(2, "0")}`);
    setOpen(false);
    triggerRef.current?.focus();
  }

  const yearButton = "inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-40";

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Pilih bulan"
        className="inline-flex h-8 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold capitalize text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        <CalendarDays size={15} className="text-slate-500" aria-hidden="true" />
        {monthLabel(month)}
        <ChevronDown size={14} className={`text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div role="dialog" aria-label="Pilih bulan" className="absolute left-0 top-full z-40 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" className={yearButton} onClick={() => setYear((value) => value - 1)} disabled={year <= minYear} aria-label="Tahun sebelumnya"><ChevronLeft size={16} /></button>
            <span className="text-sm font-semibold tabular-nums text-slate-800">{year}</span>
            <button type="button" className={yearButton} onClick={() => setYear((value) => value + 1)} disabled={year >= maxYear} aria-label="Tahun berikutnya"><ChevronRight size={16} /></button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {MONTH_SHORT.map((name, index) => {
              const selected = year === selectedYear && index === selectedIndex;
              const isCurrent = year === currentYear && index === currentIndex;
              const value = `${year}-${String(index + 1).padStart(2, "0")}`;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => pick(index)}
                  aria-pressed={selected}
                  aria-label={monthLabel(value)}
                  disabled={!inRange(value, min, max)}
                  className={`h-9 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${selected ? "bg-brand-600 text-white" : isCurrent ? "bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200 hover:bg-brand-100" : "text-slate-700 hover:bg-slate-100"}`}
                >
                  {name}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex justify-end border-t border-slate-100 pt-2">
            <Button size="sm" variant="ghost" onClick={() => { onChange(today.slice(0, 7)); setOpen(false); }} disabled={month === today.slice(0, 7) || !inRange(today.slice(0, 7), min, max)}>Bulan ini</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Satu-satunya navigasi bulan: pemilih bulan + tombol "‹ Bulan ini ›". */
export function MonthNavigator(props: Props) {
  const { month, today, onChange, min, max } = props;
  const current = today.slice(0, 7);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <MonthPicker {...props} />
      <div className="flex items-center gap-1.5">
        <Button type="button" variant="secondary" className="size-8 !px-0" onClick={() => onChange(shiftMonth(month, -1))} disabled={!inRange(shiftMonth(month, -1), min, max)} aria-label="Bulan sebelumnya"><ChevronLeft size={15} /></Button>
        <Button type="button" variant="secondary" onClick={() => onChange(current)} disabled={month === current || !inRange(current, min, max)}>Bulan ini</Button>
        <Button type="button" variant="secondary" className="size-8 !px-0" onClick={() => onChange(shiftMonth(month, 1))} disabled={!inRange(shiftMonth(month, 1), min, max)} aria-label="Bulan berikutnya"><ChevronRight size={15} /></Button>
      </div>
    </div>
  );
}
