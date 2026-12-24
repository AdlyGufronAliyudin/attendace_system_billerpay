"use client";

import { Copy, Eye, EyeOff } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import type { EmployeeFormController } from "@/features/employees/hooks/use-employee-form";

export function CreatedAccountModal({ ctrl }: { ctrl: EmployeeFormController }) {
  const { toast, created, revealPassword, setRevealPassword, onSaved } = ctrl;

  return (
    <>
      <Modal
        open={Boolean(created)}
        onClose={() => created && onSaved(created.id)}
        title="Pegawai berhasil ditambahkan"
        width="max-w-md"
      >
        {created && (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <span className="text-2xl font-semibold">✓</span>
            </div>
            <p className="text-sm text-slate-600">{created.message}</p>
            {created.temporaryPassword && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left">
                <p className="text-xs font-medium text-slate-500">
                  Password sementara
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="min-w-0 flex-1 break-all text-sm text-slate-800">
                    {revealPassword
                      ? created.temporaryPassword
                      : "••••••••••••••••••••••••"}
                  </code>
                  <button
                    type="button"
                    onClick={() => setRevealPassword((value) => !value)}
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-200"
                    aria-label="Tampilkan password"
                  >
                    {revealPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(
                        created.temporaryPassword ?? "",
                      );
                      toast({ type: "success", title: "Password disalin" });
                    }}
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-200"
                    aria-label="Salin password"
                  >
                    <Copy size={16} />
                  </button>
                </div>
              </div>
            )}
            <Button
              type="button"
              className="w-full"
              onClick={() => onSaved(created.id)}
            >
              Lanjutkan
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}
