"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toErrorMessage } from "@/shared/api/api-client";
import { leaveApi } from "@/features/leave-requests/api/leave-api";
import type { LeaveItem } from "@/features/leave-requests/types";

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function LeaveAttachment({ leave }: { leave: LeaveItem }) {
  const [state, setState] = useState<{ url: string; error: string } | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    async function load() {
      try {
        const blob = await leaveApi.attachment(leave.id);
        objectUrl = URL.createObjectURL(blob);
        if (active) setState({ url: objectUrl, error: "" });
      } catch (error) {
        if (active) setState({ url: "", error: toErrorMessage(error, "Gagal memuat bukti.") });
      }
    }
    void load();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [leave.id]);

  const isPdf = leave.attachmentMime === "application/pdf";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs text-slate-500">{leave.attachmentName} · {formatSize(leave.attachmentSize ?? 0)}</p>
        {state?.url && (
          <a href={state.url} download={leave.attachmentName ?? "bukti"} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand-600 hover:underline"><Download size={13} />Unduh</a>
        )}
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {!state ? (
          <p className="px-4 py-12 text-center text-sm text-slate-500">Memuat bukti...</p>
        ) : state.error ? (
          <p className="px-4 py-12 text-center text-sm text-red-600">{state.error}</p>
        ) : isPdf ? (
          <iframe src={state.url} title="Bukti izin" className="h-[52dvh] w-full bg-white" />
        ) : (
          <img draggable={false} src={state.url} alt="Bukti izin" className="mx-auto max-h-[52dvh] w-auto max-w-full object-contain" />
        )}
      </div>
    </div>
  );
}
