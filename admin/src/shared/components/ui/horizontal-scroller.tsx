"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const arrowClass =
  "flex size-6 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-30";

/** Satu baris yang digulir ke kiri/kanan: "< isi > [trailing]". */
export function HorizontalScroller({ label, children, trailing }: { label: string; children: ReactNode; trailing?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const node = ref.current;
    if (!node) return;
    const next = { start: node.scrollLeft <= 1, end: node.scrollLeft + node.clientWidth >= node.scrollWidth - 1 };
    setEdges((current) => (current.start === next.start && current.end === next.end ? current : next));
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    Array.from(node.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [measure, children]);

  function move(direction: 1 | -1) {
    const node = ref.current;
    node?.scrollBy({ left: direction * Math.max(node.clientWidth * 0.7, 120), behavior: "smooth" });
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <button type="button" className={arrowClass} onClick={() => move(-1)} disabled={edges.start} aria-label={`Geser ${label} ke kiri`}><ChevronLeft size={14} /></button>
      <div ref={ref} onScroll={measure} role="group" aria-label={label} className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      <button type="button" className={arrowClass} onClick={() => move(1)} disabled={edges.end} aria-label={`Geser ${label} ke kanan`}><ChevronRight size={14} /></button>
      {trailing}
    </div>
  );
}
