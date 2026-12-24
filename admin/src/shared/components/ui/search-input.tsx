"use client";

import { fieldClass } from "@/shared/components/ui/field-styles";
import { Search } from "lucide-react";

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} type="search" aria-label={placeholder} className={`${fieldClass} pl-9 pr-3`} />
    </div>
  );
}
