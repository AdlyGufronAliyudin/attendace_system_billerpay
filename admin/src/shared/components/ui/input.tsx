import { fieldClass } from "@/shared/components/ui/field-styles";
import type { InputHTMLAttributes, ReactNode } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> { error?: string; label?: ReactNode; }
export function Input({ error, label, id, className = "", ...props }: InputProps) {
  const inputId = id ?? props.name;
  return (
    <div className="w-full">
      {label && <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>}
      <input {...props} id={inputId} aria-invalid={!!error} aria-describedby={error ? `${inputId}-error` : undefined} className={`${fieldClass} ${error ? "border-red-600 ring-2 ring-red-100" : ""} ${className}`} />
      {error && <p id={`${inputId}-error`} className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
