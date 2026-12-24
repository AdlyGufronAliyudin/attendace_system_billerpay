"use client";

import { Check } from "lucide-react";
import type { StepDef } from "@/features/shift-templates/utils/template-form";

/**
 * Stepper bergaya kontrol segmented (sama dengan pilihan "Tipe template"):
 * wadah abu-abu muda, segmen aktif putih dengan bingkai & teks biru.
 * - langkah aktif              : putih, bingkai biru
 * - langkah sudah dikerjakan   : teks abu tua + centang hijau, bisa diklik untuk kembali
 * - langkah berikutnya         : teks abu muda, belum bisa diklik (tidak boleh melompat maju)
 * Seluruh tampilan stepper ada di file ini saja.
 *
 * Catatan: ukuran/ketebalan huruf sengaja dipasang pada <span> di dalam tombol,
 * karena aturan global `button { font: inherit }` di globals.css menimpa utility font pada <button>.
 */
export function TemplateStepper({
  steps,
  current,
  reached,
  onSelect,
  disabled = false,
}: {
  steps: StepDef[];
  current: number;
  reached: number;
  onSelect: (index: number) => void;
  disabled?: boolean;
}) {
  return (
    <nav aria-label="Langkah pembuatan penugasan" className="shrink-0">
      <ol className="grid gap-1 rounded-lg bg-slate-100 p-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((step, index) => {
          const isCurrent = index === current;
          const visited = index <= reached && !isCurrent;

          const tone = isCurrent
            ? "bg-white text-brand-700 shadow-sm ring-2 ring-brand-500"
            : visited
              ? "text-slate-600 hover:text-slate-800"
              : "text-slate-500";

          return (
            <li key={`${step.id}-${index}`} className="min-w-0">
              <button
                type="button"
                disabled={!visited || disabled}
                onClick={() => onSelect(index)}
                aria-current={isCurrent ? "step" : undefined}
                title={step.description}
                className={`flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md px-2 py-2 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-default ${tone}`}
              >
                {visited && <Check size={14} strokeWidth={3} className="shrink-0 text-emerald-600" aria-hidden="true" />}
                <span className="text-xs font-medium leading-tight sm:text-sm">{step.label}</span>
                <span className="sr-only">{` (langkah ${index + 1} dari ${steps.length}, ${visited ? "selesai" : isCurrent ? "sedang diisi" : "belum dikerjakan"})`}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
