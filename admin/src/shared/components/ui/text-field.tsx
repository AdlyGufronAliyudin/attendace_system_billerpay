import { RequiredMark } from "@/shared/components/ui/required-mark";
import { fieldClass } from "@/shared/components/ui/field-styles";
import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string };

export function TextField({ label, required, className = "", ...props }: Props) {
  return (
    <label className="block space-y-1.5 text-xs font-medium text-slate-600">
      {label}{required && <RequiredMark />}
      <input {...props} required={required} className={`${fieldClass} ${className}`} />
    </label>
  );
}
