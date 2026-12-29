import { employeesApi } from "@/features/employees/api/employees-api";
import type { DocumentType, EmployeeDocument, EmployeeProfile, EmployeeRole } from "@/features/employees/types";

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const DOCUMENT_ACCEPT = ".jpg,.jpeg,.png,.pdf";

export const roleLabel: Record<EmployeeRole, string> = {
  SUPERVISOR: "Supervisor",
  ADMIN: "Admin",
  PEGAWAI: "Pegawai",
};

export const documentTypeLabel: Record<DocumentType, string> = {
  CV: "CV",
  KK: "Kartu Keluarga",
  KTP: "KTP",
  IJAZAH: "Ijazah",
  LAINNYA: "Lainnya",
};

export const pendidikanOptions = ["SD", "SMP", "SMA/SMK", "D3", "S1/D4", "S2", "S3"];

export function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatFileSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatRtRw(rt: string | null | undefined, rw: string | null | undefined) {
  return rt || rw ? `${rt || "-"}/${rw || "-"}` : "-";
}

export function ktpAddressFields(profile: EmployeeProfile | null | undefined): [string, string | null | undefined][] {
  return [
    ["Alamat", profile?.alamat],
    ["RT/RW", formatRtRw(profile?.rt, profile?.rw)],
    ["Desa/Kelurahan", profile?.desa],
    ["Kecamatan", profile?.kecamatan],
    ["Kabupaten/Kota", profile?.kabupaten],
    ["Provinsi", profile?.provinsi],
  ];
}

export function domisiliAddressFields(profile: EmployeeProfile | null | undefined): [string, string | null | undefined][] {
  if (profile?.domisiliSamaKtp) return [["Keterangan", "Sama dengan alamat KTP"]];
  return [
    ["Alamat", profile?.domisiliAlamat],
    ["RT/RW", formatRtRw(profile?.domisiliRt, profile?.domisiliRw)],
    ["Desa/Kelurahan", profile?.domisiliDesa],
    ["Kecamatan", profile?.domisiliKecamatan],
    ["Kabupaten/Kota", profile?.domisiliKabupaten],
    ["Provinsi", profile?.domisiliProvinsi],
  ];
}

export async function openEmployeeDocument(userId: number, document: EmployeeDocument) {
  const url = URL.createObjectURL(await employeesApi.documentFile(userId, document.id));
  window.open(url, "_blank", "noopener");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
