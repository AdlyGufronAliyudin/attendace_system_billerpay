export type EmployeeRole = "SUPERVISOR" | "ADMIN" | "PEGAWAI";

export type EmployeeJabatan = { id: number; name: string };

export type DocumentType = "CV" | "KK" | "KTP" | "IJAZAH" | "LAINNYA";

export type EmployeeDocument = {
  id: number;
  type: DocumentType;
  originalName: string;
  mime: string;
  size: number;
  createdAt: string;
};

export type EmployeeProfile = {
  nik: string;
  noHp: string | null;
  pendidikan: string | null;
  alamat: string | null;
  provinsi: string | null;
  kabupaten: string | null;
  kecamatan: string | null;
  desa: string | null;
  wilayahKode: string | null;
  rt: string | null;
  rw: string | null;
  domisiliSamaKtp: boolean;
  domisiliAlamat: string | null;
  domisiliProvinsi: string | null;
  domisiliKabupaten: string | null;
  domisiliKecamatan: string | null;
  domisiliDesa: string | null;
  domisiliWilayahKode: string | null;
  domisiliRt: string | null;
  domisiliRw: string | null;
  tanggalMasuk: string | null;
  tanggalResign: string | null;
  lamaKerja: string | null;
};

export type Employee = {
  id: number;
  employeeCode: string;
  username: string;
  nama: string;
  photoKey: string | null;
  role: EmployeeRole;
  jabatanId: number | null;
  jabatan: EmployeeJabatan | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  profile?: EmployeeProfile | null;
  documents?: EmployeeDocument[];
};

export type EmployeeListResponse = {
  data: Employee[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};
