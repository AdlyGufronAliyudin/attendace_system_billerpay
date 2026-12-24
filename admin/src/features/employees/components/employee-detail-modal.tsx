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
  formatDate,
  formatFileSize,
  formatRtRw,
  openEmployeeDocument,
  roleLabel,
} from "@/features/employees/utils/utils";

const tabs = [
  "Kepegawaian",
  "Data Pribadi",
  "Dokumen",
  "Account",
] as const;
type Tab = (typeof tabs)[number];

function Fields({ fields }: { fields: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-slate-500">{label}</dt>
          <dd className="mt-1 break-words text-sm font-medium text-slate-800">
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
    <div className="space-y-3">
      <h4 className="border-b border-slate-100 pb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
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
            <p className="text-sm text-slate-500">
              {error ?? "Pegawai tidak ditemukan."}
            </p>
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <article className="overflow-hidden rounded-xl border border-blue-200">
            <div className="flex flex-col gap-5 bg-blue-50/40 p-4 md:flex-row">
              <div className="flex w-full shrink-0 flex-col items-center gap-2 text-center md:w-44">
                <EmployeeAvatar
                  userId={employee.id}
                  photoKey={employee.photoKey}
                  name={employee.nama}
                  className="aspect-[3/4] w-36 rounded-lg border border-slate-200 md:w-full"
                />
                <p className="break-words text-sm font-semibold uppercase text-slate-800">
                  {employee.nama}
                </p>

                <p className="text-xs text-slate-500">
                  {employee.jabatan?.name ?? "Jabatan belum diatur"}
                </p>
                <Badge variant={employee.isActive ? "success" : "default"}>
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
                      className={`shrink-0 border-b-2 px-3 py-3 text-xs font-medium ${
                        tab === item
                          ? "border-blue-600 text-blue-700"
                          : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                {/* Tinggi dikunci (h-72) + overflow-y-auto agar tidak bouncing dan bisa di-scroll */}
                <div
                  role="tabpanel"
                  className="h-72 overflow-y-auto p-4 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]"
                >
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
                    <div className="space-y-6">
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
                        <Fields
                          fields={[
                            ["Alamat", profile?.alamat],
                            ["RT/RW", formatRtRw(profile?.rt, profile?.rw)],
                            ["Desa/Kelurahan", profile?.desa],
                            ["Kecamatan", profile?.kecamatan],
                            ["Kabupaten/Kota", profile?.kabupaten],
                            ["Provinsi", profile?.provinsi],
                          ]}
                        />
                      </FieldGroup>
                       <FieldGroup title="Alamat Tempat Tinggal">
                      <Fields
                        fields={[
                          ["Alamat", profile?.alamat],
                          ["RT/RW", formatRtRw(profile?.rt, profile?.rw)],
                          ["Desa/Kelurahan", profile?.desa],
                          ["Kecamatan", profile?.kecamatan],
                          ["Kabupaten/Kota", profile?.kabupaten],
                          ["Provinsi", profile?.provinsi],
                        ]}
                      />
                    </FieldGroup>
                    </div>
                  )}

                  {tab === "Dokumen" &&
                    (documents.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        Belum ada dokumen. Tambahkan lewat Ubah Data.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {documents.map((document) => (
                          <li
                            key={document.id}
                            className="flex items-center gap-3 py-2 text-sm"
                          >
                            <FileText
                              size={16}
                              className="shrink-0 text-slate-400"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-slate-700">
                                {documentTypeLabel[document.type]}
                              </p>
                              <p className="truncate text-xs text-slate-500">
                                {document.originalName} (
                                {formatFileSize(document.size)})
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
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
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => onToggleStatus(employee)}
              >
                {employee.isActive ? "Nonaktifkan" : "Aktifkan"}
              </Button>
              <Button onClick={onEdit}>
                <Pencil size={15} />
                Ubah Data
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
