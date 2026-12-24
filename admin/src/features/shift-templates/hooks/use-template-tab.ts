"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/shared/providers/toast-provider";
import type { JabatanOption } from "@/features/jabatan/types";
import { emptyForm } from "@/features/shift-templates/utils/template-form";
import type { FormValues, GroupDraft } from "@/features/shift-templates/utils/template-form";
import { MODE_OPTIONS, PATTERN_OPTIONS } from "@/features/shift-templates/types";
import type { JabatanLite, ScheduleTemplate } from "@/features/shift-templates/types";
import { shiftTemplatesApi } from "@/features/shift-templates/api/shift-templates-api";
import { daysToDrafts, datesToDrafts } from "@/features/shift-templates/utils/template-drafts";

export function useTemplateTab(jabatan: JabatanLite[]) {
  const { toast } = useToast();
  const [items, setItems] = useState<ScheduleTemplate[]>([]);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [jabatanFilter, setJabatanFilter] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleTemplate | null>(null);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [statusTarget, setStatusTarget] = useState<ScheduleTemplate | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<ScheduleTemplate | null>(
    null,
  );
  const [detailTarget, setDetailTarget] = useState<ScheduleTemplate | null>(
    null,
  );
  const [jabatanPickerOpen, setJabatanPickerOpen] = useState(false);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);

  const [jabatanOptions, setJabatanOptions] = useState<JabatanOption[]>(() =>
    jabatan.map((item) => ({ id: item.id, name: item.name })),
  );
  const [prevJabatan, setPrevJabatan] = useState(jabatan);
  if (jabatan !== prevJabatan) {
    setPrevJabatan(jabatan);
    setJabatanOptions(
      jabatan.map((item) => ({ id: item.id, name: item.name })),
    );
  }

  const reloadJabatanOptions = useCallback(async () => {
    try {
      const result = await shiftTemplatesApi.jabatanList();
      setJabatanOptions(
        result.data.map((item) => ({ id: item.id, name: item.name })),
      );
    } catch {}
  }, []);

  const selectJabatanId = useCallback((nextId: string) => {
    setForm((current) => ({
      ...current,
      jabatanId: nextId,
      groups:
        current.jabatanId !== nextId
          ? current.groups.map((group) => ({ ...group, memberIds: [] }))
          : current.groups,
    }));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    const current = ++requestId.current;
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (jabatanFilter) params.set("jabatanId", jabatanFilter);
    try {
      const body = await shiftTemplatesApi.list(params);
      if (current !== requestId.current) return;
      setItems(body.data);
      setMeta({ total: body.meta.total, totalPages: body.meta.totalPages });
    } catch (error) {
      if (current === requestId.current)
        toast({
          type: "error",
          title: "Gagal memuat template",
          description:
            error instanceof Error ? error.message : "Periksa koneksi API.",
        });
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [page, limit, debouncedSearch, jabatanFilter, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setFormOpen(true);
  }

  function openEdit(template: ScheduleTemplate) {
    setEditing(template);
    const base = emptyForm();
    const groups: GroupDraft[] = template.groups.map((group) => ({
      key: `group-${group.id}`,
      name: group.name,
      memberIds: group.members.map((member) => member.userId),
      days: daysToDrafts(group.days),
      dates: datesToDrafts(group.dates),
    }));
    setForm({
      ...base,
      name: template.name,
      description: template.description ?? "",
      jabatanId: String(template.jabatanId),
      pattern: template.pattern,
      mode: template.mode,
      startDate: template.startDate,
      endDate: template.endDate,
      startMonth: template.startMonth,
      endMonth: template.endMonth,
      year: template.startDate.slice(0, 4),
      days: daysToDrafts(template.days),
      dates: datesToDrafts(template.dates),
      groups,
    });
    setFormOpen(true);
  }

  const selectedJabatan: JabatanOption | null = form.jabatanId
    ? (jabatanOptions.find((item) => String(item.id) === form.jabatanId) ??
      (editing && String(editing.jabatanId) === form.jabatanId
        ? { id: editing.jabatan.id, name: editing.jabatan.name }
        : null))
    : null;

  async function handleSave(payload: Record<string, unknown>) {
    setSaving(true);
    try {
      await shiftTemplatesApi.save(editing?.id, payload);
      setFormOpen(false);
      setDetailTarget(null);
      toast({
        type: "success",
        title: editing ? "Template diperbarui" : "Template dibuat",
        description:
          "Jadwal jabatan mengikuti template ini pada rentang yang dipilih.",
      });
      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast({
        type: "error",
        title: "Gagal menyimpan template",
        description:
          error instanceof Error ? error.message : "Silakan coba kembali.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus() {
    if (!statusTarget) return;
    setSaving(true);
    try {
      await shiftTemplatesApi.setStatus(statusTarget.id, !statusTarget.isActive);
      toast({
        type: "success",
        title: statusTarget.isActive
          ? "Template dinonaktifkan"
          : "Template diaktifkan",
      });
      setStatusTarget(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast({
        type: "error",
        title: "Gagal mengubah status",
        description:
          error instanceof Error ? error.message : "Silakan coba kembali.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await shiftTemplatesApi.remove(deleteTarget.id);
      toast({ type: "success", title: "Template dihapus" });
      setDeleteTarget(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast({
        type: "error",
        title: "Gagal menghapus template",
        description:
          error instanceof Error ? error.message : "Silakan coba kembali.",
      });
    } finally {
      setSaving(false);
    }
  }

  const patternLabel = (pattern: ScheduleTemplate["pattern"]) =>
    PATTERN_OPTIONS.find((option) => option.value === pattern)?.label.replace(
      "Template ",
      "",
    ) ?? pattern;
  const modeLabel = (mode: ScheduleTemplate["mode"]) =>
    MODE_OPTIONS.find((option) => option.value === mode)?.label ?? mode;

  return { jabatan, items, meta, page, setPage, limit, setLimit, search, setSearch, debouncedSearch, jabatanFilter, setJabatanFilter, filterOpen, setFilterOpen, loading, setRefreshKey, formOpen, setFormOpen, editing, form, setForm, saving, statusTarget, setStatusTarget, deleteTarget, setDeleteTarget, detailTarget, setDetailTarget, jabatanPickerOpen, setJabatanPickerOpen, closeConfirmOpen, setCloseConfirmOpen, jabatanOptions, reloadJabatanOptions, selectJabatanId, openCreate, openEdit, selectedJabatan, handleSave, handleToggleStatus, handleDelete, patternLabel, modeLabel };
}
