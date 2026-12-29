"use client";

import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { MoreVertical } from "lucide-react";

export type RowAction = { label: string; icon: ReactNode; onClick: () => void; danger?: boolean };

/** Menu titik tiga di kolom Aksi (tampilannya sama dengan tabel pegawai). */
export function RowActions({ label, actions }: { label: string; actions: RowAction[] }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  function toggleMenu() {
    if (position) return setPosition(null);
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const height = actions.length * 34 + 10;
    setPosition({
      top: Math.min(rect.bottom + 5, window.innerHeight - height - 8),
      left: Math.max(8, Math.min(rect.right - 176, window.innerWidth - 184)),
    });
  }

  return (
    <div className="flex justify-center">
      <button ref={buttonRef} type="button" onClick={toggleMenu} aria-label={label} aria-expanded={Boolean(position)} className="rounded-md p-1 text-slate-500 hover:bg-slate-100">
        <MoreVertical size={16} />
      </button>

      {position && createPortal(
        <>
          <button type="button" aria-label="Tutup menu aksi" className="fixed inset-0 z-[80] cursor-default" onClick={() => setPosition(null)} />
          <div style={{ top: position.top, left: position.left }} className="fixed z-[90] w-44 rounded-lg border border-slate-200 bg-white p-1 text-left shadow-xl">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => { setPosition(null); action.onClick(); }}
                className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs ${action.danger ? "text-red-600 hover:bg-red-50" : "text-slate-700 hover:bg-slate-50"}`}
              >
                {action.icon}{action.label}
              </button>
            ))}
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
