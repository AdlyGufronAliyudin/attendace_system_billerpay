"use client";

import { RequiredMark } from "@/shared/components/ui/required-mark";

import { useEffect, useMemo, useRef, useState } from "react";
import { Briefcase, Check, ChevronDown, Search, X } from "lucide-react";
import type { JabatanOption } from "@/features/jabatan/types";

export function JabatanField({
  value,
  options,
  onChange,
  onClear,
  onManage,
  required,
  disabled,
  className = "",
}: {
  value: JabatanOption | null;
  options: JabatanOption[];
  onChange: (jabatan: JabatanOption) => void;
  onClear?: () => void;
  onManage: () => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [prevDisabled, setPrevDisabled] = useState(disabled);
  if (disabled !== prevDisabled) {
    setPrevDisabled(disabled);
    if (disabled) {
      setOpen(false);
      setQuery("");
    }
  }
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredOptions = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return options;
    return options.filter((item) => item.name.toLowerCase().includes(keyword));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  return (
    <div className={`space-y-1.5 text-xs font-medium text-slate-600 ${className}`}>
      <span>Jabatan{required && <RequiredMark />}</span>
      <div className="flex items-center gap-2">
        <div
          ref={containerRef}
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) {
              event.stopPropagation();
              setOpen(false);
              setQuery("");
            }
          }}
          className="relative min-w-0 flex-1"
        >
          <div
          
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-expanded={open}
            aria-haspopup="listbox"
            onClick={() => {
              if (disabled) return;
              setOpen((prev) => {
                if (prev) setQuery("");
                return !prev;
              });
            }}
            onKeyDown={(event) => {
              if (disabled) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setOpen((prev) => {
                  if (prev) setQuery("");
                  return !prev;
                });
              }
            }}
            className={`flex h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border bg-white px-3 text-left text-xs font-normal outline-none transition ${
              open ? "border-brand-500 ring-2 ring-brand-100" : "border-slate-200 hover:border-slate-300"
            } ${disabled ? "pointer-events-none opacity-60" : ""}`}
          >
            <span className={`truncate ${value ? "text-slate-800" : "text-slate-500"} !text-xs`}>
              {value ? value.name : "Pilih jabatan"}
            </span>
            <div className="flex shrink-0 items-center gap-1">
              {value && onClear && !disabled && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onClear();
                  }}
                  aria-label="Kosongkan jabatan"
                  className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              )}
              <ChevronDown
                size={15}
                className={`text-slate-500 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
              />
            </div>
          </div>

          {open && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
              <div className="relative border-b border-slate-100">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari jabatan..."
                  className="h-9 w-full bg-transparent pl-8 pr-8 text-xs font-normal text-slate-700 outline-none placeholder:text-slate-500"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <ul role="listbox" className="max-h-48 overflow-y-auto py-1 text-xs font-normal">
                {filteredOptions.length === 0 ? (
                  <li className="px-3 py-3 text-center text-xs font-normal text-slate-500">
                    {options.length === 0 ? "Belum ada data jabatan." : "Jabatan tidak ditemukan."}
                  </li>
                ) : (
                  filteredOptions.map((option) => {
                    const selected = value?.id === option.id;
                    return (
                      <li key={option.id} role="option" aria-selected={selected}>
                        <button
                          type="button"
                          onClick={() => {
                            onChange(option);
                            setOpen(false);
                            setQuery("");
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-normal transition hover:bg-slate-50 ${
                            selected ? "bg-brand-50/60 font-medium text-brand-700" : "text-slate-700"
                          }`}
                        >
                          <span className="truncate">{option.name}</span>
                          {selected && <Check size={15} className="shrink-0 text-brand-600" />}
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onManage}
          disabled={disabled}
          title="Kelola Jabatan"
          aria-label="Kelola Jabatan"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-60"
        >
          <Briefcase size={16} />
        </button>
      </div>
    </div>
  );
}
