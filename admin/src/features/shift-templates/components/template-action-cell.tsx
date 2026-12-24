"use client";

import { useRef, useState } from "react";
import { Eye, Pencil, Power, Trash2, MoreVertical } from "lucide-react";
import type { ScheduleTemplate } from "@/features/shift-templates/types";

export function TemplateActionCell({
  template,
  onDetail,
  onEdit,
  onToggle,
  onDelete,
}: {
  template: ScheduleTemplate;
  onDetail: () => void;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  function toggleMenu() {
    if (position) return setPosition(null);
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({
      top: Math.min(rect.bottom + 5, window.innerHeight - 190),
      left: Math.max(8, Math.min(rect.right - 176, window.innerWidth - 184)),
    });
  }
  const run = (action: () => void) => {
    setPosition(null);
    action();
  };
  return (
    <div className="flex justify-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        aria-label={`Aksi template ${template.name}`}
        aria-expanded={Boolean(position)}
        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
      >
        <MoreVertical size={16} />
      </button>
      {position && (
        <>
          <button
            type="button"
            aria-label="Tutup menu aksi"
            className="fixed inset-0 z-[80] cursor-default"
            onClick={() => setPosition(null)}
          />
          <div
            style={{ top: position.top, left: position.left }}
            className="fixed z-[90] w-44 rounded-lg border border-slate-200 bg-white p-1 text-left shadow-xl"
          >
            <button
              type="button"
              onClick={() => run(onDetail)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
            >
              <Eye size={14} />
              Lihat Kalender
            </button>
            <button
              type="button"
              onClick={() => run(onEdit)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
            >
              <Pencil size={14} />
              Edit
            </button>
            <button
              type="button"
              onClick={() => run(onToggle)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
            >
              <Power size={14} />
              {template.isActive ? "Nonaktifkan" : "Aktifkan"}
            </button>
            <button
              type="button"
              onClick={() => run(onDelete)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-red-600 hover:bg-red-50"
            >
              <Trash2 size={14} />
              Hapus
            </button>
          </div>
        </>
      )}
    </div>
  );
}
