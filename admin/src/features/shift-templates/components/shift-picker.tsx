"use client";

import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { contrastText } from "@/features/shift-templates/types";
import type { Shift } from "@/features/shift-templates/types";

export function ShiftField({
  selected,
  onOpen,
  disabled,
  placeholder = "Pilih shift",
}: {
  selected: Shift[];
  onOpen: () => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={disabled}
      className="flex min-h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-sm font-normal outline-none hover:border-slate-300 focus-visible:border-blue-500 disabled:opacity-60"
    >
      {selected.length === 0 ? (
        <span className="truncate text-slate-400">{placeholder}</span>
      ) : (
        <span className="flex min-w-0 flex-wrap gap-1.5">
          {selected.map((shift) => (
            <span key={shift.id} className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold" style={{ backgroundColor: shift.color, color: contrastText(shift.color) }}>
              {shift.code}<span className="font-normal tabular-nums opacity-90">{shift.startTime}-{shift.endTime}</span>
            </span>
          ))}
        </span>
      )}
      <ChevronsUpDown size={15} className="shrink-0 text-slate-400" />
    </button>
  );
}

export function ShiftPickerModal({
  open,
  onClose,
  title,
  shifts,
  selectedIds,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  shifts: Shift[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
}) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return keyword ? shifts.filter((shift) => `${shift.name} ${shift.code}`.toLowerCase().includes(keyword)) : shifts;
  }, [shifts, search]);

  function toggle(id: number) {
    onChange(selectedIds.includes(id) ? selectedIds.filter((value) => value !== id) : [...selectedIds, id]);
  }

  function close() {
    setSearch("");
    onClose();
  }

  return (
    <Modal open={open} onClose={close} title={title} description="Pilih satu atau lebih shift untuk hari ini." width="max-w-lg">
      <div className="space-y-4">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama / kode shift..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        </div>
        <div className="max-h-[46dvh] overflow-y-auto rounded-xl border border-slate-200 [scrollbar-width:thin]">
          {filtered.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">{shifts.length === 0 ? "Belum ada shift aktif." : "Shift tidak ditemukan."}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((shift) => {
                const selected = selectedIds.includes(shift.id);
                return (
                  <li key={shift.id} className={selected ? "bg-blue-50/60" : ""}>
                    <button type="button" onClick={() => toggle(shift.id)} aria-pressed={selected} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                      <span className="size-8 shrink-0 rounded-lg" style={{ backgroundColor: shift.color }} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-800">{shift.name} <span className="font-normal text-slate-400">({shift.code})</span>{!shift.isActive && <span className="ml-1 text-xs font-normal text-amber-600">nonaktif</span>}</span>
                        <span className="block text-xs tabular-nums text-slate-500">{shift.startTime} – {shift.endTime}</span>
                      </span>
                      <span className={`flex size-5 shrink-0 items-center justify-center rounded border ${selected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 bg-white"}`}>{selected && <Check size={13} />}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-xs text-slate-500">{selectedIds.length} shift dipilih</span>
          <div className="flex gap-2">
            {selectedIds.length > 0 && <Button type="button" variant="ghost" onClick={() => onChange([])}>Kosongkan</Button>}
            <Button type="button" onClick={close}>Selesai</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
