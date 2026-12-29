import type { JabatanOption } from "@/features/jabatan/types";
import type { DocumentType, Employee, EmployeeRole } from "@/features/employees/types";
import type { WilayahLevel } from "@/features/employees/hooks/use-wilayah";
import { documentTypeLabel } from "@/features/employees/utils/utils";

export const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-400";
export const labelClass = "space-y-1.5 text-xs font-medium text-slate-600";
export const scroll = "[scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]";

export const wilayahFields: {
  level: WilayahLevel;
  label: string;
  parent?: WilayahLevel;
}[] = [
  { level: "province", label: "Provinsi" },
  { level: "regency", label: "Kabupaten/Kota", parent: "province" },
  { level: "district", label: "Kecamatan", parent: "regency" },
  { level: "village", label: "Desa/Kelurahan", parent: "district" },
];

export const documentTypes = Object.keys(documentTypeLabel) as DocumentType[];

export type FormState = {
  employeeCode: string;
  username: string;
  password: string;
  role: EmployeeRole;
  nik: string;
  nama: string;
  jabatan: JabatanOption | null;
  noHp: string;
  pendidikan: string;
  alamat: string;
  rt: string;
  rw: string;
  domisiliSamaKtp: boolean;
  domisiliAlamat: string;
  domisiliRt: string;
  domisiliRw: string;
  tanggalMasuk: string;
  tanggalResign: string;
};

export function initialState(employee?: Employee): FormState {
  const profile = employee?.profile;
  return {
    employeeCode: employee?.employeeCode ?? "",
    username: employee?.username ?? "",
    password: "",
    role: employee?.role ?? "PEGAWAI",
    nik: profile?.nik ?? "",
    nama: employee?.nama ?? "",
    jabatan: employee?.jabatan
      ? { id: employee.jabatan.id, name: employee.jabatan.name }
      : null,
    noHp: profile?.noHp ?? "",
    pendidikan: profile?.pendidikan ?? "",
    alamat: profile?.alamat ?? "",
    rt: profile?.rt ?? "",
    rw: profile?.rw ?? "",
    domisiliSamaKtp: profile?.domisiliSamaKtp ?? false,
    domisiliAlamat: profile?.domisiliAlamat ?? "",
    domisiliRt: profile?.domisiliRt ?? "",
    domisiliRw: profile?.domisiliRw ?? "",
    tanggalMasuk: profile?.tanggalMasuk ?? "",
    tanggalResign: profile?.tanggalResign ?? "",
  };
}

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

