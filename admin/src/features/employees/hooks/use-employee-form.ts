"use client";

import { jabatanApi } from "@/features/jabatan/api/jabatan-api";
import { useCallback, useEffect, useRef, useState } from "react";
import { getMe } from "@/shared/lib/auth";
import type { AuthUser } from "@/shared/lib/auth";
import type { JabatanOption } from "@/features/jabatan/types";
import { useToast } from "@/shared/providers/toast-provider";
import type { DocumentType, Employee, EmployeeDocument } from "@/features/employees/types";
import { useWilayah } from "@/features/employees/hooks/use-wilayah";
import { MAX_DOCUMENT_BYTES } from "@/features/employees/utils/utils";
import { documentTypes, FormState, initialState, MAX_PHOTO_BYTES } from "@/features/employees/utils/employee-form-state";
import { employeesApi } from "@/features/employees/api/employees-api";
import { toErrorMessage } from "@/shared/api/api-client";

export type EmployeeFormProps = {
  employee?: Employee;
  onSaved: (id: number) => void;
  onCancel: () => void;
  onDirty: () => void;
  onSavingChange: (saving: boolean) => void;
};

export type EmployeeFormController = ReturnType<typeof useEmployeeForm>;

export function useEmployeeForm({ employee, onSaved, onCancel, onDirty, onSavingChange }: EmployeeFormProps) {
  const { toast } = useToast();
  const isEdit = Boolean(employee);
  const [me, setMe] = useState<AuthUser | null>(null);
  const [form, setForm] = useState<FormState>(() => initialState(employee));
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const wilayah = useWilayah(employee?.profile ?? {});
  const wilayahDomisili = useWilayah({
    provinsi: employee?.profile?.domisiliProvinsi,
    kabupaten: employee?.profile?.domisiliKabupaten,
    kecamatan: employee?.profile?.domisiliKecamatan,
    desa: employee?.profile?.domisiliDesa,
    wilayahKode: employee?.profile?.domisiliWilayahKode,
  });

  const [jabatanOptions, setJabatanOptions] = useState<JabatanOption[]>([]);
  const [manageJabatanOpen, setManageJabatanOpen] = useState(false);

  const [documents, setDocuments] = useState<EmployeeDocument[]>(
    employee?.documents ?? [],
  );
  const [pending, setPending] = useState<Partial<Record<DocumentType, File>>>(
    {},
  );
  const fileInputs = useRef<
    Partial<Record<DocumentType, HTMLInputElement | null>>
  >({});

  const [created, setCreated] = useState<{
    id: number;
    temporaryPassword: string | null;
    message: string;
  } | null>(null);
  const [revealPassword, setRevealPassword] = useState(false);

  useEffect(() => {
    let active = true;
    void getMe()
      .then((value) => {
        if (active) setMe(value);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const loadJabatanOptions = useCallback(async () => {
    try {
      setJabatanOptions(await jabatanApi.options());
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

  const handleJabatanChanged = useCallback(
    (event: {
      type: "created" | "updated" | "deleted";
      jabatan: JabatanOption;
    }) => {
      void loadJabatanOptions();
      if (event.type === "created") return;
      setForm((current) => {
        if (current.jabatan?.id !== event.jabatan.id) return current;
        return {
          ...current,
          jabatan: event.type === "deleted" ? null : event.jabatan,
        };
      });
    },
    [loadJabatanOptions],
  );

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url);
    },
    [photo],
  );
  useEffect(() => {
    onSavingChange(saving);
  }, [saving, onSavingChange]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    onDirty();
    setForm((current) => ({ ...current, [key]: value }));
  };
  const digits = (value: string, max: number) =>
    value.replace(/\D/g, "").slice(0, max);

  function choosePhoto(file: File | undefined) {
    if (!file) return;
    if (!/\.(jpe?g|png)$/i.test(file.name)) {
      toast({
        type: "error",
        title: "Format tidak didukung",
        description: "Foto harus berupa JPG atau PNG.",
      });
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast({
        type: "error",
        title: "Foto terlalu besar",
        description: "Ukuran foto maksimal 2 MB.",
      });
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
      if (photo) await employeesApi.uploadPhoto(userId, photo.file);
      else await employeesApi.removePhoto(userId);
      return true;
    } catch {
      return false;
    }
  }

  function addPending(type: DocumentType, file: File | undefined) {
    if (!file) return;
    if (!/\.(jpe?g|png|pdf)$/i.test(file.name)) {
      toast({
        type: "error",
        title: "Format tidak didukung",
        description: "Dokumen harus berupa JPG, PNG, atau PDF.",
      });
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      toast({
        type: "error",
        title: "File terlalu besar",
        description: "Ukuran dokumen maksimal 5 MB.",
      });
      return;
    }
    onDirty();
    setPending((current) => ({ ...current, [type]: file }));
  }

  function clearPending(type: DocumentType) {
    setPending((current) => {
      const next = { ...current };
      delete next[type];
      return next;
    });
  }

  async function removeDocument(document: EmployeeDocument) {
    if (!employee) return;
    try {
      await employeesApi.removeDocument(employee.id, document.id);
      setDocuments((current) =>
        current.filter((item) => item.id !== document.id),
      );
    } catch (error) {
      toast({
        type: "error",
        title: "Gagal menghapus dokumen",
        description:
          toErrorMessage(error),
      });
    }
  }

  async function uploadPending(userId: number) {
    const failed: string[] = [];
    for (const type of documentTypes) {
      const file = pending[type];
      if (!file) continue;
      try {
        await employeesApi.uploadDocument(userId, type, file);
        // satu file per jenis dokumen: hapus dokumen lama setelah yang baru berhasil diunggah
        const old = documents.find((item) => item.type === type);
        if (old)
          await employeesApi.removeDocument(userId, old.id).catch(() => undefined);
      } catch {
        failed.push(file.name);
      }
    }
    return failed;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isEdit && !form.jabatan) {
      toast({
        type: "error",
        title: "Jabatan belum dipilih",
        description: "Pilih jabatan pegawai terlebih dahulu.",
      });
      return;
    }

    // Saat "sama dengan KTP" dicentang, API yang mengosongkan alamat tinggal.
    const domisiliPayload = () => {
      if (form.domisiliSamaKtp) return {};
      const area = wilayahDomisili.resolve();
      return {
        domisiliAlamat: form.domisiliAlamat.trim() || null,
        domisiliRt: form.domisiliRt || null,
        domisiliRw: form.domisiliRw || null,
        domisiliProvinsi: area.provinsi,
        domisiliKabupaten: area.kabupaten,
        domisiliKecamatan: area.kecamatan,
        domisiliDesa: area.desa,
        domisiliWilayahKode: area.wilayahKode,
      };
    };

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
      domisiliSamaKtp: form.domisiliSamaKtp,
      ...domisiliPayload(),
      tanggalMasuk: form.tanggalMasuk || null,
      ...(isEdit ? { tanggalResign: form.tanggalResign || null } : {}),
      ...wilayah.resolve(),
    };
    if (form.password.trim()) payload.password = form.password;

    setSaving(true);
    try {
      const result = await employeesApi.save(employee?.id, payload);
      if (!(await savePhoto(result.data.id))) {
        toast({
          type: "error",
          title: "Foto gagal disimpan",
          description:
            "Data pegawai tersimpan. Coba unggah foto lagi lewat Ubah Data.",
        });
      }
      const failed = await uploadPending(result.data.id);
      if (failed.length > 0) {
        toast({
          type: "error",
          title: "Sebagian dokumen gagal diunggah",
          description: `${failed.join(", ")}. Unggah ulang melalui Ubah Data.`,
        });
      }

      if (isEdit) {
        toast({ type: "success", title: "Data pegawai diperbarui" });
        onSaved(result.data.id);
        return;
      }
      setCreated({
        id: result.data.id,
        temporaryPassword: result.temporaryPassword ?? null,
        message:
          result.passwordWasGenerated === false
            ? "Akun dibuat menggunakan password yang Anda tentukan."
            : "Simpan password sementara ini dan berikan kepada pegawai. Password tidak dapat ditampilkan kembali.",
      });
    } catch (error) {
      toast({
        type: "error",
        title: isEdit
          ? "Gagal memperbarui pegawai"
          : "Gagal menambahkan pegawai",
        description:
          toErrorMessage(error),
      });
    } finally {
      setSaving(false);
    }
  }

  return { toast, isEdit, me, form, saving, photo, removePhoto, photoInput, showPassword, setShowPassword, wilayah, wilayahDomisili, jabatanOptions, manageJabatanOpen, setManageJabatanOpen, documents, pending, fileInputs, created, revealPassword, setRevealPassword, handleJabatanChanged, set, digits, choosePhoto, clearPhoto, addPending, clearPending, removeDocument, handleSubmit, employee, onSaved, onCancel, onDirty };
}
