"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Copy, Eye, EyeOff, FileText, Trash2, Upload } from "lucide-react";
import { apiFetch, getMe } from "@/lib/auth";
import type { AuthUser } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { JabatanField } from "@/components/jabatan/jabatan-field";
import { JabatanPickerModal } from "@/components/jabatan/jabatan-picker-modal";
import type { JabatanListResponse, JabatanOption } from "@/components/jabatan/types";
import { useToast } from "@/providers/toast-provider";
import type { DocumentType, Employee, EmployeeDocument, EmployeeRole } from "./types";
import { EmployeeAvatar } from "./employee-avatar";
import { useWilayah } from "./use-wilayah";
import type { WilayahLevel } from "./use-wilayah";
import {
  DOCUMENT_ACCEPT,
  MAX_DOCUMENT_BYTES,
  documentTypeLabel,
  formatFileSize,
  openEmployeeDocument,
  pendidikanOptions,
} from "./utils";

const inputClass = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-400";
const labelClass = "space-y-1.5 text-xs font-medium text-slate-600";
const scroll = "[scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]";

const wilayahFields: { level: WilayahLevel; label: string; parent?: WilayahLevel }[] = [
  { level: "province", label: "Provinsi" },
  { level: "regency", label: "Kabupaten/Kota", parent: "province" },
  { level: "district", label: "Kecamatan", parent: "regency" },
  { level: "village", label: "Desa/Kelurahan", parent: "district" },
];

type PendingDocument = { key: number; type: DocumentType; file: File };

type FormState = {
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
  tanggalMasuk: string;
  tanggalResign: string;
};

function initialState(employee?: Employee): FormState {
  const profile = employee?.profile;
  return {
    employeeCode: employee?.employeeCode ?? "",
    username: employee?.username ?? "",
    password: "",
    role: employee?.role ?? "PEGAWAI",
    nik: profile?.nik ?? "",
    nama: employee?.nama ?? "",
    jabatan: employee?.jabatan ? { id: employee.jabatan.id, name: employee.jabatan.name } : null,
    noHp: profile?.noHp ?? "",
    pendidikan: profile?.pendidikan ?? "",
    alamat: profile?.alamat ?? "",
    rt: profile?.rt ?? "",
    rw: profile?.rw ?? "",
    tanggalMasuk: profile?.tanggalMasuk ?? "",
    tanggalResign: profile?.tanggalResign ?? "",
  };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <p className="border-b border-slate-100 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </div>
  );
}

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export function EmployeeForm({
  employee,
  onSaved,
  onCancel,
  onDirty,
  onSavingChange,
}: {
  employee?: Employee;
  onSaved: (id: number) => void;
  onCancel: () => void;
  onDirty: () => void;
  onSavingChange: (saving: boolean) => void;
}) {
  const { toast } = useToast();
  const isEdit = Boolean(employee);
  const [me, setMe] = useState<AuthUser | null>(null);
  const [form, setForm] = useState<FormState>(() => initialState(employee));
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const wilayah = useWilayah(employee?.profile);

  const [jabatanOptions, setJabatanOptions] = useState<JabatanOption[]>([]);
  const [manageJabatanOpen, setManageJabatanOpen] = useState(false);

  const [documents, setDocuments] = useState<EmployeeDocument[]>(employee?.documents ?? []);
  const [pending, setPending] = useState<PendingDocument[]>([]);
  const [documentType, setDocumentType] = useState<DocumentType>("KTP");
  const fileInput = useRef<HTMLInputElement>(null);
  const pendingKey = useRef(0);

  const [created, setCreated] = useState<{ id: number; temporaryPassword: string | null; message: string } | null>(null);
  const [revealPassword, setRevealPassword] = useState(false);

  useEffect(() => {
    let active = true;
    void getMe().then((value) => { if (active) setMe(value); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  const loadJabatanOptions = useCallback(async () => {
    try {
      const response = await apiFetch("/jabatan?page=1&limit=100");
      if (!response.ok) throw new Error(await readError(response));
      const result = (await response.json()) as JabatanListResponse;
      setJabatanOptions(result.data.map((item) => ({ id: item.id, name: item.name })));
    } catch {
      setJabatanOptions([]);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadJabatanOptions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadJabatanOptions]);

  const handleJabatanChanged = useCallback((event: { type: "created" | "updated" | "deleted"; jabatan: JabatanOption }) => {
    void loadJabatanOptions();
    if (event.type === "created") return;
    setForm((current) => {
      if (current.jabatan?.id !== event.jabatan.id) return current;
      return { ...current, jabatan: event.type === "deleted" ? null : event.jabatan };
    });
  }, [loadJabatanOptions]);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  useEffect(() => { onSavingChange(saving); }, [saving, onSavingChange]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    onDirty();
    setForm((current) => ({ ...current, [key]: value }));
  };
  const digits = (value: string, max: number) => value.replace(/\D/g, "").slice(0, max);

  function choosePhoto(file: File | undefined) {
    if (!file) return;
    if (!/\.(jpe?g|png)$/i.test(file.name)) {
      toast({ type: "error", title: "Format tidak didukung", description: "Foto harus berupa JPG atau PNG." });
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast({ type: "error", title: "Foto terlalu besar", description: "Ukuran foto maksimal 2 MB." });
      return;
    }
    onDirty();
    setRemovePhoto(false);
    setPhoto({ file, url: URL.createObjectURL(file) });
  }

  function clearPhoto() {
    onDirty();
    setPhoto(null);
    setRemovePhoto(Boolean(employee?.photoKey));
  }

  async function savePhoto(userId: number) {
    if (!photo && !removePhoto) return true;
    try {
      const body = new FormData();
      if (photo) body.set("file", photo.file);
      const response = await apiFetch(`/users/${userId}/photo`, photo ? { method: "POST", body } : { method: "DELETE" });
      return response.ok;
    } catch {
      return false;
    }
  }

  function addPending(file: File | undefined) {
    if (!file) return;
    if (!/\.(jpe?g|png|pdf)$/i.test(file.name)) {
      toast({ type: "error", title: "Format tidak didukung", description: "Dokumen harus berupa JPG, PNG, atau PDF." });
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      toast({ type: "error", title: "File terlalu besar", description: "Ukuran dokumen maksimal 5 MB." });
      return;
    }
    onDirty();
    setPending((current) => [...current, { key: ++pendingKey.current, type: documentType, file }]);
  }

  async function removeDocument(document: EmployeeDocument) {
    if (!employee) return;
    try {
      const response = await apiFetch(`/users/${employee.id}/documents/${document.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await readError(response));
      setDocuments((current) => current.filter((item) => item.id !== document.id));
    } catch (error) {
      toast({ type: "error", title: "Gagal menghapus dokumen", description: error instanceof Error ? error.message : "Silakan coba kembali." });
    }
  }

  async function uploadPending(userId: number) {
    const failed: string[] = [];
    for (const item of pending) {
      const body = new FormData();
      body.set("type", item.type);
      body.set("file", item.file);
      try {
        const response = await apiFetch(`/users/${userId}/documents`, { method: "POST", body });
        if (!response.ok) throw new Error(await readError(response));
      } catch {
        failed.push(item.file.name);
      }
    }
    return failed;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isEdit && !form.jabatan) {
      toast({ type: "error", title: "Jabatan belum dipilih", description: "Pilih jabatan pegawai terlebih dahulu." });
      return;
    }

    const payload: Record<string, unknown> = {
      employeeCode: form.employeeCode,
      username: form.username,
      nama: form.nama,
      role: form.role,
      nik: form.nik,
      jabatanId: form.jabatan ? form.jabatan.id : null,
      noHp: form.noHp || null,
      pendidikan: form.pendidikan || null,
      alamat: form.alamat.trim() || null,
      rt: form.rt || null,
      rw: form.rw || null,
      tanggalMasuk: form.tanggalMasuk || null,
      ...(isEdit ? { tanggalResign: form.tanggalResign || null } : {}),
      ...wilayah.resolve(),
    };
    if (form.password.trim()) payload.password = form.password;

    setSaving(true);
    try {
      const response = await apiFetch(isEdit ? `/users/${employee!.id}` : "/users", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(await readError(response));
      const result = (await response.json()) as { data: Employee; temporaryPassword?: string | null; passwordWasGenerated?: boolean };
      if (!(await savePhoto(result.data.id))) {
        toast({ type: "error", title: "Foto gagal disimpan", description: "Data pegawai tersimpan. Coba unggah foto lagi lewat Ubah Data." });
      }
      const failed = await uploadPending(result.data.id);
      if (failed.length > 0) {
        toast({ type: "error", title: "Sebagian dokumen gagal diunggah", description: `${failed.join(", ")}. Unggah ulang melalui Ubah Data.` });
      }

      if (isEdit) {
        toast({ type: "success", title: "Data pegawai diperbarui" });
        onSaved(result.data.id);
        return;
      }
      setCreated({
        id: result.data.id,
        temporaryPassword: result.temporaryPassword ?? null,
        message: result.passwordWasGenerated === false
          ? "Akun dibuat menggunakan password yang Anda tentukan."
          : "Simpan password sementara ini dan berikan kepada pegawai. Password tidak dapat ditampilkan kembali.",
      });
    } catch (error) {
      toast({ type: "error", title: isEdit ? "Gagal memperbarui pegawai" : "Gagal menambahkan pegawai", description: error instanceof Error ? error.message : "Silakan coba kembali." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
      <div className={`min-h-0 flex-1 space-y-8 overflow-auto pr-1 ${scroll}`}>
        <div className="flex items-center gap-4">
          <EmployeeAvatar
            userId={employee?.id}
            photoKey={removePhoto ? null : employee?.photoKey}
            previewUrl={photo?.url}
            name={form.nama || "pegawai"}
            className="aspect-[3/4] w-24 rounded-lg border border-slate-200"
          />
          <div className="space-y-2">
            <input ref={photoInput} type="file" accept=".jpg,.jpeg,.png" className="hidden" onChange={(e) => { choosePhoto(e.target.files?.[0]); e.target.value = ""; }} />
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" onClick={() => photoInput.current?.click()} disabled={saving}><Camera size={15} />Pilih foto</Button>
              {(photo || (employee?.photoKey && !removePhoto)) && (
                <Button type="button" variant="ghost" onClick={clearPhoto} disabled={saving}><Trash2 size={15} />Hapus foto</Button>
              )}
            </div>
            <p className="text-[11px] text-slate-400">JPG atau PNG, maksimal 2 MB.</p>
          </div>
        </div>

        <Section title="Data pribadi">
          <label className={labelClass}>NIK*
            <input required inputMode="numeric" pattern="\d{16}" title="NIK terdiri dari 16 digit angka" value={form.nik} onChange={(e) => set("nik", digits(e.target.value, 16))} placeholder="16 digit NIK" className={`${inputClass} tabular-nums`} />
          </label>
          <label className={labelClass}>Nama lengkap*
            <input required minLength={2} maxLength={120} value={form.nama} onChange={(e) => set("nama", e.target.value)} placeholder="Masukkan nama lengkap" className={inputClass} />
          </label>
          <label className={labelClass}>ID Pegawai*
            <input required minLength={2} maxLength={30} pattern="[A-Za-z0-9._\-]+" title="Huruf, angka, titik, garis bawah, atau tanda hubung" value={form.employeeCode} onChange={(e) => set("employeeCode", e.target.value.toUpperCase())} placeholder="Contoh: EMP-0010" className={inputClass} />
          </label>
          <JabatanField
            required={!isEdit}
            value={form.jabatan}
            options={jabatanOptions}
            onChange={(jabatan) => set("jabatan", jabatan)}
            onClear={isEdit ? () => set("jabatan", null) : undefined}
            onManage={() => setManageJabatanOpen(true)}
            disabled={saving}
          />
          <label className={labelClass}>No HP
            <input type="tel" inputMode="tel" maxLength={16} value={form.noHp} onChange={(e) => set("noHp", e.target.value.replace(/[^\d+]/g, ""))} placeholder="08xxxxxxxxxx" className={inputClass} />
          </label>
          <label className={labelClass}>Pendidikan terakhir
            <select value={form.pendidikan} onChange={(e) => set("pendidikan", e.target.value)} className={inputClass}>
              <option value="">Pilih pendidikan</option>
              {pendidikanOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        </Section>

        <Section title="Alamat">
          {wilayahFields.map(({ level, label, parent }) => (
            <label key={level} className={labelClass}>{label}
              <select value={wilayah.codes[level]} onChange={(e) => { onDirty(); wilayah.select(level, e.target.value); }} disabled={Boolean(parent) && !wilayah.codes[parent!]} className={inputClass}>
                <option value="">{`Pilih ${label.toLowerCase()}`}</option>
                {wilayah.options[level].map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </select>
            </label>
          ))}
          <label className={`${labelClass} sm:col-span-2 lg:col-span-1`}>Alamat
            <input maxLength={255} value={form.alamat} onChange={(e) => set("alamat", e.target.value)} placeholder="Nama jalan, nomor rumah, dll" className={inputClass} />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className={labelClass}>RT
              <input inputMode="numeric" value={form.rt} onChange={(e) => set("rt", digits(e.target.value, 3))} placeholder="001" className={inputClass} />
            </label>
            <label className={labelClass}>RW
              <input inputMode="numeric" value={form.rw} onChange={(e) => set("rw", digits(e.target.value, 3))} placeholder="001" className={inputClass} />
            </label>
          </div>
          {wilayah.error && <p className="text-xs text-red-600 sm:col-span-2 lg:col-span-3">Data wilayah gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.</p>}
        </Section>

        <Section title="Kepegawaian">
          <label className={labelClass}>Tanggal masuk
            <input type="date" value={form.tanggalMasuk} onChange={(e) => set("tanggalMasuk", e.target.value)} className={inputClass} />
          </label>
          {isEdit && (
            <label className={labelClass}>Tanggal resign
              <input type="date" min={form.tanggalMasuk || undefined} value={form.tanggalResign} onChange={(e) => set("tanggalResign", e.target.value)} className={inputClass} />
            </label>
          )}
          <p className="self-end pb-2 text-[11px] text-slate-400">
            {isEdit
              ? "Lama kerja dihitung otomatis dari tanggal masuk hingga tanggal resign atau hari ini."
              : "Lama kerja dihitung otomatis dari tanggal masuk hingga hari ini."}
          </p>
        </Section>

        <Section title="Akun login">
          <label className={labelClass}>Username*
            <input required minLength={3} maxLength={50} value={form.username} onChange={(e) => set("username", e.target.value)} placeholder="Masukkan username" className={inputClass} />
          </label>
          <label className={labelClass}>{isEdit ? "Password baru" : "Password"} <span className="font-normal text-slate-400">(opsional)</span>
            <div className="relative">
              <input type={showPassword ? "text" : "password"} minLength={8} maxLength={128} autoComplete="new-password" value={form.password} onChange={(e) => set("password", e.target.value)} placeholder={isEdit ? "Kosongkan jika tidak diubah" : "Kosongkan untuk generate otomatis"} className={`${inputClass} pr-10`} />
              <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"} className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-slate-100">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </div>
            <span className="block text-[11px] font-normal text-slate-400">{isEdit ? "Minimal 8 karakter. Jika diisi, pegawai harus login ulang." : "Minimal 8 karakter. Jika kosong, sistem membuat password sementara."}</span>
          </label>
          <label className={labelClass}>Role akun
            <select value={form.role} onChange={(e) => set("role", e.target.value as EmployeeRole)} className={inputClass}>
              <option value="PEGAWAI">Pegawai</option>
              <option value="ADMIN">Admin</option>
              {(me?.role === "SUPERVISOR" || form.role === "SUPERVISOR") && <option value="SUPERVISOR" disabled={me?.role !== "SUPERVISOR"}>Supervisor</option>}
            </select>
          </label>
        </Section>

        <div className="space-y-4">
          <p className="border-b border-slate-100 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Dokumen</p>
          <div className="flex flex-wrap items-end gap-2">
            <label className={`${labelClass} w-44`}>Jenis dokumen
              <select value={documentType} onChange={(e) => setDocumentType(e.target.value as DocumentType)} className={inputClass}>
                {(Object.keys(documentTypeLabel) as DocumentType[]).map((type) => <option key={type} value={type}>{documentTypeLabel[type]}</option>)}
              </select>
            </label>
            <input ref={fileInput} type="file" accept={DOCUMENT_ACCEPT} className="hidden" onChange={(e) => { addPending(e.target.files?.[0]); e.target.value = ""; }} />
            <Button type="button" variant="secondary" className="h-10" onClick={() => fileInput.current?.click()} disabled={saving}><Upload size={15} />Pilih file</Button>
            <p className="pb-2 text-[11px] text-slate-400">JPG, PNG, atau PDF, maksimal 5 MB per file.</p>
          </div>
          {documents.length + pending.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada dokumen.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {documents.map((document) => (
                <li key={`d${document.id}`} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <FileText size={16} className="shrink-0 text-slate-400" />
                  <button type="button" onClick={() => void openEmployeeDocument(employee!.id, document).catch(() => toast({ type: "error", title: "Gagal membuka dokumen" }))} className="min-w-0 flex-1 truncate text-left text-slate-700 hover:text-blue-600">
                    <span className="font-medium">{documentTypeLabel[document.type]}</span> · {document.originalName}
                  </button>
                  <span className="shrink-0 text-xs text-slate-400">{formatFileSize(document.size)}</span>
                  <button type="button" onClick={() => void removeDocument(document)} aria-label="Hapus dokumen" className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
                </li>
              ))}
              {pending.map((item) => (
                <li key={`p${item.key}`} className="flex items-center gap-3 bg-blue-50/40 px-3 py-2 text-sm">
                  <FileText size={16} className="shrink-0 text-blue-500" />
                  <span className="min-w-0 flex-1 truncate text-slate-700"><span className="font-medium">{documentTypeLabel[item.type]}</span> · {item.file.name}</span>
                  <span className="shrink-0 text-xs text-slate-400">{formatFileSize(item.file.size)}</span>
                  <button type="button" onClick={() => setPending((current) => current.filter((entry) => entry.key !== item.key))} aria-label="Batalkan dokumen" className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>Batal</Button>
        <Button type="submit" loading={saving}>{isEdit ? "Simpan Perubahan" : "Tambah Pegawai"}</Button>
      </div>

      <JabatanPickerModal
        open={manageJabatanOpen}
        onClose={() => setManageJabatanOpen(false)}
        selectedId={form.jabatan?.id}
        onChanged={handleJabatanChanged}
      />

      <Modal open={Boolean(created)} onClose={() => created && onSaved(created.id)} title="Pegawai berhasil ditambahkan" width="max-w-md">
        {created && (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><span className="text-2xl font-semibold">✓</span></div>
            <p className="text-sm text-slate-600">{created.message}</p>
            {created.temporaryPassword && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left">
                <p className="text-xs font-medium text-slate-500">Password sementara</p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="min-w-0 flex-1 break-all text-sm text-slate-800">{revealPassword ? created.temporaryPassword : "••••••••••••••••••••••••"}</code>
                  <button type="button" onClick={() => setRevealPassword((value) => !value)} className="rounded-md p-2 text-slate-500 hover:bg-slate-200" aria-label="Tampilkan password">{revealPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                  <button type="button" onClick={() => { void navigator.clipboard.writeText(created.temporaryPassword ?? ""); toast({ type: "success", title: "Password disalin" }); }} className="rounded-md p-2 text-slate-500 hover:bg-slate-200" aria-label="Salin password"><Copy size={16} /></button>
                </div>
              </div>
            )}
            <Button type="button" className="w-full" onClick={() => onSaved(created.id)}>Lanjutkan</Button>
          </div>
        )}
      </Modal>
    </form>
  );
}
