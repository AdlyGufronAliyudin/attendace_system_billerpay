"use client";

import { FileText, Trash2, Upload } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { DOCUMENT_ACCEPT, documentTypeLabel, formatFileSize, openEmployeeDocument } from "@/features/employees/utils/utils";
import { documentTypes } from "@/features/employees/utils/employee-form-state";
import type { EmployeeFormController } from "@/features/employees/hooks/use-employee-form";

export function DocumentsSection({ ctrl }: { ctrl: EmployeeFormController }) {
  const { toast, saving, documents, pending, fileInputs, addPending, clearPending, removeDocument, employee } = ctrl;

  return (
    <>
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Dokumen
            </p>
            <p className="mt-1 text-micro text-slate-500">
              Satu file untuk setiap jenis dokumen. JPG, PNG, atau PDF, maksimal
              5 MB. Memilih file baru akan mengganti file lama.
            </p>
          </div>
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {documentTypes.map((type) => {
              const saved = documents.find((item) => item.type === type);
              const file = pending[type];
              return (
                <li
                  key={type}
                  className={`flex flex-wrap items-center gap-3 px-3 py-2.5 text-sm ${file ? "bg-brand-50/40" : ""}`}
                >
                  <FileText
                    size={16}
                    className={`shrink-0 ${file ? "text-brand-500" : "text-slate-500"}`}
                  />
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium text-slate-700">
                      {documentTypeLabel[type]}
                    </p>
                    {file ? (
                      <p className="truncate text-xs text-brand-600">
                        {file.name} ({formatFileSize(file.size)})
                        {saved ? " · akan mengganti file lama" : ""}
                      </p>
                    ) : saved ? (
                      <button
                        type="button"
                        onClick={() =>
                          void openEmployeeDocument(employee!.id, saved).catch(
                            () =>
                              toast({
                                type: "error",
                                title: "Gagal membuka dokumen",
                              }),
                          )
                        }
                        className="block max-w-full truncate text-left text-xs text-slate-500 hover:text-brand-600"
                      >
                        {saved.originalName} ({formatFileSize(saved.size)})
                      </button>
                    ) : (
                      <p className="text-xs text-slate-500">Belum ada file</p>
                    )}
                  </div>
                  <input
                    ref={(node) => {
                      fileInputs.current[type] = node;
                    }}
                    type="file"
                    accept={DOCUMENT_ACCEPT}
                    className="hidden"
                    onChange={(e) => {
                      addPending(type, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => fileInputs.current[type]?.click()}
                      disabled={saving}
                    >
                      <Upload size={14} />
                      {saved || file ? "Ganti file" : "Pilih file"}
                    </Button>
                    {file ? (
                      <button
                        type="button"
                        onClick={() => clearPending(type)}
                        aria-label={`Batalkan ${documentTypeLabel[type]}`}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    ) : saved ? (
                      <button
                        type="button"
                        onClick={() => void removeDocument(saved)}
                        aria-label={`Hapus ${documentTypeLabel[type]}`}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
    </>
  );
}
