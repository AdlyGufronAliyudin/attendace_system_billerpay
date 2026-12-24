import { apiFetch } from "@/shared/lib/auth";
import { readError } from "@/shared/lib/api-error";
import type { DocumentType, EmployeeDocument, EmployeeRole } from "@/features/employees/types";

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

export async function openEmployeeDocument(userId: number, document: EmployeeDocument) {
  const response = await apiFetch(`/users/${userId}/documents/${document.id}/file`);
  if (!response.ok) throw new Error(await readError(response));
  const url = URL.createObjectURL(await response.blob());
  window.open(url, "_blank", "noopener");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
