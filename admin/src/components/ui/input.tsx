import type { InputHTMLAttributes, ReactNode } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> { error?: string; label?: ReactNode; }
export function Input({ error, label, id, className = "", ...props }: InputProps) {
  const inputId = id ?? props.name;
  return (
    <div className="w-full">
      {label && <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>}
      <input {...props} id={inputId} aria-invalid={!!error} aria-describedby={error ? `${inputId}-error` : undefined} className={`min-h-10 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100 ${error ? "border-red-500 ring-2 ring-red-100" : "border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"} ${className}`} />
      {error && <p id={`${inputId}-error`} className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
