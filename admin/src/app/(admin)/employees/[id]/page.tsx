"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, FileText, Pencil } from "lucide-react";
import { apiFetch } from "@/shared/lib/auth";
import { readError } from "@/shared/lib/api-error";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { Toolbar } from "@/shared/components/ui/toolbar";
import { EmployeeState } from "@/features/employees/components/employee-state";
import { useEmployee } from "@/features/employees/hooks/use-employee";
import {
  documentTypeLabel,
  formatDate,
  formatFileSize,
  formatRtRw,
  openEmployeeDocument,
  roleLabel,
} from "@/features/employees/utils/utils";
import { useToast } from "@/shared/providers/toast-provider";

const scroll = "[scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]";

function Section({ title, fields }: { title: string; fields: [string, ReactNode][] }) {
  return (
    <div className="space-y-4">
      <p className="border-b border-slate-100 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</p>
      <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
        {fields.map(([label, value]) => (
          <div key={label}>
            <p className="text-xs text-slate-500">{label}</p>
            <div className="mt-1 text-sm font-medium text-slate-800">{value || "-"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function EmployeeDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { toast } = useToast();
  const [refreshKey, setRefreshKey] = useState(0);
  const { employee, loading, error } = useEmployee(Number(params.id), refreshKey);
  const [statusOpen, setStatusOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!employee) return <EmployeeState loading={loading} error={error} />;

  const profile = employee.profile;
  const documents = employee.documents ?? [];

  async function handleToggleStatus() {
    if (!employee) return;
    setSaving(true);
    try {
      const response = await apiFetch(`/users/${employee.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !employee.isActive }),
      });
      if (!response.ok) throw new Error(await readError(response));
      toast({ type: "success", title: employee.isActive ? "Akun dinonaktifkan" : "Akun diaktifkan" });
      setRefreshKey((value) => value + 1);
    } catch (reason) {
      toast({ type: "error", title: "Gagal mengubah status", description: reason instanceof Error ? reason.message : "Silakan coba kembali." });
    } finally {
      setStatusOpen(false);
      setSaving(false);
    }
  }

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[360px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={
            <>
              <Button variant="secondary" onClick={() => router.push("/employees")} aria-label="Kembali"><ArrowLeft size={15} /></Button>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-slate-800">{employee.nama}</p>
                <p className="truncate text-xs text-slate-500">{employee.jabatan ? employee.jabatan.name : "Jabatan belum diatur"}</p>
              </div>
            </>
          }
          right={
            <>
              <Button variant="secondary" onClick={() => setStatusOpen(true)}>{employee.isActive ? "Nonaktifkan" : "Aktifkan"}</Button>
              <Button onClick={() => router.push(`/employees/${employee.id}/edit`)}><Pencil size={15} />Edit</Button>
            </>
          }
        />
      </div>

      <div className={`min-h-0 flex-1 space-y-8 overflow-auto rounded-lg border border-slate-200 bg-white p-4 ${scroll}`}>
        <Section
          title="Data pribadi"
          fields={[
            ["NIK", profile?.nik],
            ["Nama lengkap", employee.nama],
            ["ID Pegawai", employee.employeeCode],
            ["Jabatan", employee.jabatan?.name ?? "Belum diatur"],
            ["No HP", profile?.noHp],
            ["Pendidikan terakhir", profile?.pendidikan],
          ]}
        />
        <Section
          title="Alamat"
          fields={[
            ["Provinsi", profile?.provinsi],
            ["Kabupaten/Kota", profile?.kabupaten],
            ["Kecamatan", profile?.kecamatan],
            ["Desa/Kelurahan", profile?.desa],
            ["Alamat", profile?.alamat],
            ["RT/RW", formatRtRw(profile?.rt, profile?.rw)],
          ]}
        />
        <Section
          title="Kepegawaian"
          fields={[
            ["Tanggal masuk", formatDate(profile?.tanggalMasuk)],
            ["Tanggal resign", formatDate(profile?.tanggalResign)],
            ["Lama kerja", profile?.lamaKerja],
          ]}
        />
        <Section
          title="Akun login"
          fields={[
            ["Username", employee.username],
            ["Role", roleLabel[employee.role]],
            ["Status", <Badge key="status" variant={employee.isActive ? "success" : "default"}>{employee.isActive ? "Aktif" : "Nonaktif"}</Badge>],
          ]}
        />

        <div className="space-y-4">
          <p className="border-b border-slate-100 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Dokumen</p>
          {documents.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada dokumen.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {documents.map((document) => (
                <li key={document.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <FileText size={16} className="shrink-0 text-slate-400" />
                  <span className="min-w-0 flex-1 truncate text-slate-700"><span className="font-medium">{documentTypeLabel[document.type]}</span> · {document.originalName}</span>
                  <span className="shrink-0 text-xs text-slate-400">{formatFileSize(document.size)}</span>
                  <Button size="sm" variant="secondary" onClick={() => void openEmployeeDocument(employee.id, document).catch(() => toast({ type: "error", title: "Gagal membuka dokumen" }))}>Buka</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <Modal open={statusOpen} onClose={() => !saving && setStatusOpen(false)} title={employee.isActive ? "Nonaktifkan Akun" : "Aktifkan Akun"} description="Konfirmasi perubahan status akun." closeDisabled={saving}>
        <div className="space-y-5">
          <p className="text-sm text-slate-600">Apakah kamu yakin ingin {employee.isActive ? "menonaktifkan" : "mengaktifkan"} akun <strong>{employee.nama}</strong>?</p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setStatusOpen(false)} disabled={saving}>Batal</Button>
            <Button variant={employee.isActive ? "danger" : "primary"} onClick={() => void handleToggleStatus()} loading={saving}>{employee.isActive ? "Nonaktifkan" : "Aktifkan"}</Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
