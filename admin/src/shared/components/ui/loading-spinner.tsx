import { LoaderCircle } from "lucide-react";

export function LoadingSpinner({ label = "Memuat...", fullScreen = false }: { label?: string; fullScreen?: boolean }) {
  return (
    <div className={`flex items-center justify-center gap-2 text-sm text-slate-500 ${fullScreen ? "min-h-dvh" : "py-8"}`} role="status" aria-live="polite">
      <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
