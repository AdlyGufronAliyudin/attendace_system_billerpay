"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, Check, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { apiFetch } from "@/shared/lib/auth";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { useToast } from "@/shared/providers/toast-provider";
import type { Jabatan, JabatanListResponse, JabatanOption } from "@/features/jabatan/types";

const PAGE_LIMIT = 100;

async function readError(response: Response) {
  try {
    const body = await response.json();
    return Array.isArray(body.message) ? body.message.join(", ") : body.message ?? "Terjadi kesalahan.";
  } catch {
    return "Terjadi kesalahan pada server.";
  }
}

type FormState = { mode: "create" } | { mode: "edit"; jabatan: Jabatan } | null;

export function JabatanPickerModal({
  open,
  onClose,
  onSelect,
  selectedId,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  onSelect?: (jabatan: JabatanOption) => void;
  selectedId?: number | null;
  onChanged?: (event: { type: "created" | "updated" | "deleted"; jabatan: JabatanOption }) => void;
}) {
  const { toast } = useToast();
  const [items, setItems] = useState<Jabatan[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<FormState>(null);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Jabatan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    const current = ++requestId.current;
    setLoading(true);
    const params = new URLSearchParams({ page: "1", limit: String(PAGE_LIMIT) });
    if (debouncedSearch) params.set("search", debouncedSearch);

    try {
      const response = await apiFetch(`/jabatan?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const result = (await response.json()) as JabatanListResponse;
      if (current !== requestId.current) return;
      setItems(result.data);
      setTotal(result.meta.total);
    } catch (error) {
      if (current === requestId.current) {
        toast({ type: "error", title: "Gagal memuat jabatan", description: error instanceof Error ? error.message : "Periksa koneksi API." });
      }
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [debouncedSearch, toast]);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) {
      setSearch("");
      setDebouncedSearch("");
      setForm(null);
      setDeleteTarget(null);
    }
  }

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, load]);

  function openCreate() {
    setForm({ mode: "create" });
    setFormName("");
    setFormDescription("");
  }

  function openEdit(jabatan: Jabatan) {
    setForm({ mode: "edit", jabatan });
    setFormName(jabatan.name);
    setFormDescription(jabatan.description ?? "");
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!form) return;
    setSaving(true);
    try {
      const isEdit = form.mode === "edit";
      const response = await apiFetch(isEdit ? `/jabatan/${form.jabatan.id}` : "/jabatan", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: formName, description: formDescription.trim() || null }),
      });
      if (!response.ok) throw new Error(await readError(response));
      const result = (await response.json()) as { data: Jabatan };
      toast({ type: "success", title: isEdit ? "Jabatan diperbarui" : "Jabatan ditambahkan" });
      setForm(null);
      onChanged?.({ type: isEdit ? "updated" : "created", jabatan: { id: result.data.id, name: result.data.name } });
      await load();
    } catch (error) {
      toast({ type: "error", title: "Gagal menyimpan jabatan", description: error instanceof Error ? error.message : "Silakan coba kembali." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await apiFetch(`/jabatan/${deleteTarget.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await readError(response));
      toast({ type: "success", title: "Jabatan dihapus" });
      onChanged?.({ type: "deleted", jabatan: { id: deleteTarget.id, name: deleteTarget.name } });
      setDeleteTarget(null);
      await load();
    } catch (error) {
      toast({ type: "error", title: "Jabatan tidak dapat dihapus", description: error instanceof Error ? error.message : "Silakan coba kembali." });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const busy = saving || deleting;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={onSelect ? "Pilih Jabatan" : "Kelola Jabatan"}
      description={onSelect ? "Cari, pilih, atau kelola daftar jabatan." : "Tambah, ubah, atau hapus jabatan."}
      width="max-w-2xl"
      closeDisabled={busy}
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari jabatan..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <Button type="button" onClick={openCreate} disabled={busy || form?.mode === "create"}>
            <Plus size={16} />Tambah
          </Button>
        </div>

        {form && (
          <form onSubmit={handleSave} className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
            <p className="text-sm font-semibold text-slate-800">{form.mode === "edit" ? "Edit Jabatan" : "Jabatan Baru"}</p>
            <label className="block space-y-1.5 text-xs font-medium text-slate-600">Nama jabatan*
              <input
                required
                minLength={2}
                maxLength={100}
                autoFocus
                value={formName}
                onChange={(event) => setFormName(event.target.value)}
                placeholder="Contoh: Kasir"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-medium text-slate-600">Deskripsi <span className="font-normal text-slate-400">(opsional)</span>
              <input
                maxLength={500}
                value={formDescription}
                onChange={(event) => setFormDescription(event.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500"
              />
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setForm(null)} disabled={saving}>Batal</Button>
              <Button type="submit" size="sm" loading={saving}>Simpan</Button>
            </div>
          </form>
        )}

        <div className="max-h-[46dvh] overflow-y-auto rounded-xl border border-slate-200 [scrollbar-width:thin]">
          {loading && items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">Memuat jabatan...</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              {debouncedSearch ? "Jabatan tidak ditemukan." : "Belum ada jabatan. Klik Tambah untuk membuat jabatan pertama."}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((jabatan) => {
                const selected = selectedId === jabatan.id;
                const confirming = deleteTarget?.id === jabatan.id;
                return (
                  <li key={jabatan.id} className={`px-4 py-3 ${selected ? "bg-blue-50/60" : ""}`}>
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800">{jabatan.name}</p>
                        <p className="mt-0.5 flex items-center gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1"><Users size={12} />{jabatan.userCount} pegawai</span>
                          {jabatan.scheduleTemplates.length > 0 && <span className="inline-flex items-center gap-1 text-blue-600"><CalendarDays size={12} />{jabatan.scheduleTemplates.length} template jadwal</span>}
                          {jabatan.description && <span className="truncate">{jabatan.description}</span>}
                        </p>
                      </div>
                      {!confirming && (
                        <div className="flex shrink-0 items-center gap-1">
                          {onSelect && (
                            <Button
                              type="button"
                              size="sm"
                              variant={selected ? "secondary" : "primary"}
                              disabled={busy}
                              onClick={() => onSelect({ id: jabatan.id, name: jabatan.name })}
                            >
                              {selected && <Check size={14} />}{selected ? "Dipilih" : "Pilih"}
                            </Button>
                          )}
                          <button type="button" disabled={busy} onClick={() => openEdit(jabatan)} aria-label={`Edit ${jabatan.name}`} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"><Pencil size={15} /></button>
                          <button type="button" disabled={busy} onClick={() => setDeleteTarget(jabatan)} aria-label={`Hapus ${jabatan.name}`} className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"><Trash2 size={15} /></button>
                        </div>
                      )}
                    </div>
                    {confirming && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-100 bg-red-50/60 px-3 py-2">
                        <p className="text-xs text-red-700">
                          {jabatan.userCount > 0
                            ? `Masih dipakai ${jabatan.userCount} pegawai, jabatan tidak dapat dihapus.`
                            : jabatan.scheduleTemplates.length > 0
                              ? `Masih memiliki ${jabatan.scheduleTemplates.length} template jadwal. Hapus template di menu Shift & Jadwal terlebih dahulu.`
                              : `Hapus jabatan ${jabatan.name}?`}
                        </p>
                        <div className="flex gap-2">
                          <Button type="button" size="sm" variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>Batal</Button>
                          {jabatan.userCount === 0 && jabatan.scheduleTemplates.length === 0 && (
                            <Button type="button" size="sm" variant="danger" onClick={() => void handleDelete()} loading={deleting}>Hapus</Button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {total > PAGE_LIMIT && (
          <p className="text-xs text-slate-400">Menampilkan {PAGE_LIMIT} dari {total} jabatan. Gunakan pencarian untuk mempersempit.</p>
        )}

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>Tutup</Button>
        </div>
      </div>
    </Modal>
  );
}
