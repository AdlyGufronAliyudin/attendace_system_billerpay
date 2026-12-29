"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { FileText, Pencil } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { LoadingSpinner } from "@/shared/components/ui/loading-spinner";
import { Modal } from "@/shared/components/ui/modal";
import { useToast } from "@/shared/providers/toast-provider";
import { EmployeeAvatar } from "@/features/employees/components/employee-avatar";
import type { Employee } from "@/features/employees/types";
import { useEmployee } from "@/features/employees/hooks/use-employee";
import {
  documentTypeLabel,
  domisiliAddressFields,
  ktpAddressFields,
  formatDate,
  formatFileSize,
  openEmployeeDocument,
  roleLabel,
} from "@/features/employees/utils/utils";

const tabs = ["Kepegawaian", "Data Pribadi", "Dokumen", "Account"] as const;
type Tab = (typeof tabs)[number];

function Fields({ fields }: { fields: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[11px] text-slate-500">{label}</dt>
          <dd className="mt-0.5 break-words text-[11px] font-medium text-slate-800">
            {value || "-"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function FieldGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2.5">
      <h4 className="border-b border-slate-100 pb-1 !text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {title}
      </h4>
      {children}
    </div>
  );
}

export function EmployeeDetailModal({
  employeeId,
  refreshKey,
  onClose,
  onEdit,
  onToggleStatus,
}: {
  employeeId: number;
  refreshKey: number;
  onClose: () => void;
  onEdit: () => void;
  onToggleStatus: (employee: Employee) => void;
}) {
  const { toast } = useToast();
  const { employee, loading, error } = useEmployee(employeeId, refreshKey);
  const [tab, setTab] = useState<Tab>("Kepegawaian");

  const profile = employee?.profile;
  const documents = employee?.documents ?? [];

  return (
    <Modal open onClose={onClose} title="Kartu Pegawai" width="max-w-4xl">
      {!employee ? (
        <div className="flex h-[360px] items-center justify-center">
          {loading ? (
            <LoadingSpinner />
          ) : (
            <p className="text-xs text-slate-500">
              {error ?? "Pegawai tidak ditemukan."}
            </p>
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <article className="overflow-hidden rounded-xl border border-brand-200">
            <div className="flex flex-col gap-4 bg-brand-50/40 p-3.5 md:flex-row">
              <div className="flex w-full shrink-0 flex-col items-center gap-1.5 text-center md:w-40">
                <EmployeeAvatar
                  userId={employee.id}
                  photoKey={employee.photoKey}
                  name={employee.nama}
                  className="aspect-[3/4] w-32 rounded-lg border border-slate-200 md:w-full"
                />
                <p className="mt-0.5 break-words text-xs font-semibold uppercase leading-snug text-slate-800">
                  {employee.nama}
                </p>

                <p className="text-[11px] text-slate-500">
                  {employee.jabatan?.name ?? "Jabatan belum diatur"}
                </p>
                <Badge
                  variant={employee.isActive ? "success" : "default"}
                  className="!text-[10px]"
                >
                  {employee.isActive ? "aktif bekerja" : "sudah resign"}
                </Badge>
              </div>

              <div className="flex min-w-0 flex-1 flex-col rounded-lg border border-slate-200 bg-white">
                <div
                  role="tablist"
                  className="flex shrink-0 overflow-x-auto border-b border-slate-100 px-2"
                >
                  {tabs.map((item) => (
                    <button
                      key={item}
                      type="button"
                      role="tab"
                      aria-selected={tab === item}
                      onClick={() => setTab(item)}
                      className={`shrink-0 border-b-2 px-2.5 py-2 !text-[11px] font-medium ${
                        tab === item
                          ? "border-brand-600 text-brand-700"
                          : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <div role="tabpanel" className="h-72 overflow-y-auto p-3.5">
                  {tab === "Kepegawaian" && (
                    <Fields
                      fields={[
                        ["ID Pegawai", employee.employeeCode],
                        ["Jabatan", employee.jabatan?.name ?? "Belum diatur"],
                        ["Tanggal masuk", formatDate(profile?.tanggalMasuk)],
                        ["Tanggal resign", formatDate(profile?.tanggalResign)],
                        ["Lama kerja", profile?.lamaKerja],
                      ]}
                    />
                  )}

                  {tab === "Data Pribadi" && (
                    <div className="space-y-5">
                      <FieldGroup title="Data Pribadi">
                        <Fields
                          fields={[
                            ["NIK", profile?.nik],
                            ["Nama lengkap", employee.nama],
                            ["No HP", profile?.noHp],
                            ["Pendidikan terakhir", profile?.pendidikan],
                          ]}
                        />
                      </FieldGroup>

                      <FieldGroup title="Alamat KTP">
                        <Fields fields={ktpAddressFields(profile)} />
                      </FieldGroup>

                      <FieldGroup title="Alamat Tempat Tinggal">
                        <Fields fields={domisiliAddressFields(profile)} />
                      </FieldGroup>
                    </div>
                  )}

                  {tab === "Dokumen" &&
                    (documents.length === 0 ? (
                      <p className="text-[11px] text-slate-500">
                        Belum ada dokumen. Tambahkan lewat Ubah Data.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {documents.map((document) => (
                          <li
                            key={document.id}
                            className="flex items-center gap-2.5 py-2"
                          >
                            <FileText
                              size={14}
                              className="shrink-0 text-slate-500"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-medium text-slate-700">
                                {documentTypeLabel[document.type]}
                              </p>
                              <p className="truncate text-[10px] text-slate-500">
                                {document.originalName} (
                                {formatFileSize(document.size)})
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
                              className="!h-7 !px-2.5 !text-[11px]"
                              onClick={() =>
                                void openEmployeeDocument(
                                  employee.id,
                                  document,
                                ).catch(() =>
                                  toast({
                                    type: "error",
                                    title: "Gagal membuka dokumen",
                                  }),
                                )
                              }
                            >
                              Buka
                            </Button>
                          </li>
                        ))}
                      </ul>
                    ))}

                  {tab === "Account" && (
                    <Fields
                      fields={[
                        ["Username", employee.username],
                        ["Role", roleLabel[employee.role]],
                      ]}
                    />
                  )}
                </div>
              </div>
            </div>
          </article>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <Button onClick={onEdit} className="!h-8 !px-3 !text-xs">
              <Pencil size={11} />
              Ubah
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
