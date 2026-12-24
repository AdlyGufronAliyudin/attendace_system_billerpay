import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string };

export function TextField({ label, className = "", ...props }: Props) {
  return (
    <label className="block space-y-1.5 text-xs font-medium text-slate-600">
      {label}
      <input {...props} className={`h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 ${className}`} />
    </label>
  );
}
