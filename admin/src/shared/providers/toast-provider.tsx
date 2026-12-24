"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Modal } from "@/shared/components/ui/modal";
import { Button } from "@/shared/components/ui/button";

type ToastType = "success" | "error" | "info";

type ToastInput = {
  title: string;
  description?: string;
  type?: ToastType;
};

type ToastItem = ToastInput & {
  id: number;
};

type ToastContextValue = {
  toast: (input: ToastInput) => void;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const value = useContext(ToastContext);

  if (!value) {
    throw new Error("useToast must be used inside ToastProvider");
  }

  return value;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((current) =>
      current.filter((item) => item.id !== id)
    );
  }, []);

  const toast = useCallback((input: ToastInput) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);

    setItems((current) => [
      ...current,
      {
        ...input,
        id,
        type: input.type ?? "info",
      },
    ]);
  }, []);

  const value = useMemo(
    () => ({ toast, dismiss }),
    [toast, dismiss]
  );

  const activeToast = items[0];

  const isSuccess = activeToast?.type === "success";
  const isError = activeToast?.type === "error";

  return (
    <ToastContext.Provider value={value}>
      {children}

      <Modal
        open={Boolean(activeToast)}
        onClose={() => {
          if (activeToast) dismiss(activeToast.id);
        }}
        title={activeToast?.title ?? "Informasi"}
        width="max-w-md"
      >
        {activeToast && (
          <div className="space-y-4 text-center">

            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                isSuccess
                  ? "bg-emerald-100 text-emerald-600"
                  : isError
                    ? "bg-red-100 text-red-600"
                    : "bg-brand-100 text-brand-600"
              }`}
            >
              <span className="text-2xl font-semibold">
                {isSuccess ? "✓" : isError ? "×" : "i"}
              </span>
            </div>

            <p className="text-sm text-slate-600">
              {activeToast.description ?? "Proses telah selesai."}
            </p>

            <Button
              className="w-full"
              onClick={() => dismiss(activeToast.id)}
            >
              Lanjutkan
            </Button>

          </div>
        )}
      </Modal>
    </ToastContext.Provider>
  );
}
