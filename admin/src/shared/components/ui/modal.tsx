"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { ReactNode } from "react";
import { X } from "lucide-react";

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  width = "max-w-xl",
  closeDisabled = false,
  fixedHeight = false,
  height = "h-[min(46rem,calc(100dvh-2rem))]",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  width?: string;
  closeDisabled?: boolean;
  fixedHeight?: boolean;
  /** Kelas tinggi dialog saat `fixedHeight` aktif. Default sama seperti sebelumnya (46rem). */
  height?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const openRef = useRef(open);
  useEffect(() => { openRef.current = open; }, [open]);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open, mounted]);

  if (!mounted) return null;

  return createPortal(
    <dialog
      ref={ref}
      onClose={(event) => {
        event.stopPropagation();
        if (event.target !== event.currentTarget || !open) return;
        const dialog = event.currentTarget;
        if (!closeDisabled) onClose();
        window.setTimeout(() => { if (openRef.current && dialog.isConnected && !dialog.open) dialog.showModal(); }, 0);
      }}
      onCancel={(event) => { event.stopPropagation(); event.preventDefault(); if (event.target === event.currentTarget && !closeDisabled) onClose(); }}
      onClick={(event) => { event.stopPropagation(); if (event.target === event.currentTarget && !closeDisabled) onClose(); }}
      onKeyDown={(event) => event.stopPropagation()}
      onSubmit={(event) => event.stopPropagation()}
      className={`m-auto w-[calc(100vw-2rem)] ${width} max-h-[calc(100dvh-2rem)] ${fixedHeight ? `${height} overflow-hidden open:flex open:flex-col` : "overflow-y-auto"} rounded-2xl border border-slate-200 bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/40`}
    >
      <div className={`${fixedHeight ? "shrink-0" : "sticky top-0 z-10"} flex items-start justify-between gap-4 border-b border-slate-100 bg-white px-5 py-4`}>
        <div className="min-w-0"><h2 className="text-base font-semibold">{title}</h2>{description && <p className="mt-1 text-sm text-slate-500">{description}</p>}</div>
        <button type="button" disabled={closeDisabled} onClick={onClose} aria-label="Tutup dialog" className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40"><X size={18}/></button>
      </div>
      <div className={fixedHeight ? "flex min-h-0 flex-1 flex-col p-5" : "p-5"}>{children}</div>
    </dialog>,
    document.body,
  );
}
