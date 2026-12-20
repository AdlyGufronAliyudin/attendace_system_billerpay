"use client";

import { Check } from "lucide-react";
import type { StepDef } from "./template-form";

/**
 * Stepper horizontal: lingkaran bernomor yang dihubungkan garis.
 * - langkah aktif    : lingkaran biru dengan cincin
 * - langkah sudah dikunjungi : lingkaran hijau + centang (bisa diklik untuk kembali)
 * - langkah berikutnya : lingkaran abu-abu berbingkai
 * Seluruh tampilan stepper ada di file ini saja, sehingga mudah disesuaikan.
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
      <ol className="flex items-center">
        {steps.map((step, index) => {
          const isCurrent = index === current;
          const visited = index <= reached && !isCurrent;
          const last = index === steps.length - 1;
          const connectorDone = index + 1 <= reached;

          const circle = isCurrent
            ? "bg-blue-600 text-white ring-4 ring-blue-100"
            : visited
              ? "bg-emerald-600 text-white"
              : "border-2 border-slate-300 bg-white text-slate-500";
          const title = isCurrent ? "text-slate-900" : visited ? "text-emerald-700" : "text-slate-500";

          return (
            <li key={`${step.id}-${index}`} className={`flex items-center gap-3 ${last ? "" : "flex-1"}`}>
              <button
                type="button"
                disabled={!visited || disabled}
                onClick={() => onSelect(index)}
                aria-current={isCurrent ? "step" : undefined}
                className="group flex min-w-0 items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-default"
              >
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${circle}`}>
                  {visited ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : index + 1}
                </span>
                <span className={`min-w-0 ${isCurrent ? "block" : "hidden sm:block"}`}>
                  <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-400">Langkah {index + 1}</span>
                  <span className={`block truncate text-sm font-semibold ${title} ${visited ? "group-hover:underline" : ""}`}>{step.label}</span>
                  {step.description && <span className="hidden truncate text-xs text-slate-500 lg:block">{step.description}</span>}
                </span>
                <span className="sr-only">{visited ? " (selesai)" : isCurrent ? " (sedang diisi)" : " (belum dikerjakan)"}</span>
              </button>
              {!last && <span aria-hidden="true" className={`h-0.5 min-w-4 flex-1 rounded-full transition-colors ${connectorDone ? "bg-emerald-400" : "bg-slate-200"}`} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
