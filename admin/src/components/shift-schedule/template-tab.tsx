"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarRange,
  Eye,
  Filter,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  MoreVertical,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Toolbar } from "@/components/ui/toolbar";
import { useToast } from "@/providers/toast-provider";
import { JabatanField } from "@/components/jabatan/jabatan-field";
import { JabatanPickerModal } from "@/components/jabatan/jabatan-picker-modal";
import type {
  JabatanListResponse,
  JabatanOption,
} from "@/components/jabatan/types";
import type { DateMap } from "./template-schedule-editor";
import { TemplateCalendar } from "./template-calendar";
import { TemplateWizard } from "./template-wizard";
import { emptyForm } from "./template-form";
import type { FormValues, GroupDraft } from "./template-form";
import {
  MODE_OPTIONS,
  PATTERN_OPTIONS,
  WEEKDAYS,
  formatRange,
  rangeSpan,
  shiftToDraft,
} from "../shift-schedule/types";
import type {
  JabatanLite,
  ScheduleTemplate,
  TemplateDate,
  TemplateDay,
  TemplateListResponse,
} from "../shift-schedule/types";

function daysToDrafts(days: TemplateDay[]) {
  return WEEKDAYS.map((weekday) => {
    const day = days.find((item) => item.weekday === weekday.value);
    const work = Boolean(day && !day.isDayOff && day.shifts.length > 0);
    return {
      weekday: weekday.value,
      work,
      shifts: work
        ? day!.shifts.slice(0, 1).map((entry) => shiftToDraft(entry.shift))
        : [],
    };
  });
}

function datesToDrafts(dates: TemplateDate[]): DateMap {
  const result: DateMap = {};
  dates.forEach((item) => {
    result[item.date] = item.shifts
      .slice(0, 1)
      .map((entry) => shiftToDraft(entry.shift));
  });
  return result;
}

function TemplateActionCell({
  template,
  onDetail,
  onEdit,
  onToggle,
  onDelete,
}: {
  template: ScheduleTemplate;
  onDetail: () => void;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  function toggleMenu() {
    if (position) return setPosition(null);
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({
      top: Math.min(rect.bottom + 5, window.innerHeight - 190),
      left: Math.max(8, Math.min(rect.right - 176, window.innerWidth - 184)),
    });
  }
  const run = (action: () => void) => {
    setPosition(null);
    action();
  };
  return (
    <div className="flex justify-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        aria-label={`Aksi template ${template.name}`}
        aria-expanded={Boolean(position)}
        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
      >
        <MoreVertical size={16} />
      </button>
      {position && (
        <>
          <button
            type="button"
            aria-label="Tutup menu aksi"
            className="fixed inset-0 z-[80] cursor-default"
            onClick={() => setPosition(null)}
          />
          <div
            style={{ top: position.top, left: position.left }}
            className="fixed z-[90] w-44 rounded-lg border border-slate-200 bg-white p-1 text-left shadow-xl"
          >
            <button
              type="button"
              onClick={() => run(onDetail)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
            >
              <Eye size={14} />
              Lihat Kalender
            </button>
            <button
              type="button"
              onClick={() => run(onEdit)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
            >
              <Pencil size={14} />
              Edit
            </button>
            <button
              type="button"
              onClick={() => run(onToggle)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
            >
              <Power size={14} />
              {template.isActive ? "Nonaktifkan" : "Aktifkan"}
            </button>
            <button
              type="button"
              onClick={() => run(onDelete)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-red-600 hover:bg-red-50"
            >
              <Trash2 size={14} />
              Hapus
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function TemplateTab({ jabatan }: { jabatan: JabatanLite[] }) {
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
      const response = await apiFetch("/jabatan?page=1&limit=100");
      if (!response.ok) return;
      const result = (await response.json()) as JabatanListResponse;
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
      const response = await apiFetch(
        `/schedule-templates?${params.toString()}`,
      );
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as TemplateListResponse;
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
      const response = await apiFetch(
        editing ? `/schedule-templates/${editing.id}` : "/schedule-templates",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) throw new Error(await readError(response));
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
      const response = await apiFetch(
        `/schedule-templates/${statusTarget.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !statusTarget.isActive }),
        },
      );
      if (!response.ok) throw new Error(await readError(response));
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
      const response = await apiFetch(
        `/schedule-templates/${deleteTarget.id}`,
        { method: "DELETE" },
      );
      if (!response.ok) throw new Error(await readError(response));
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

  const columns: DataTableColumn<ScheduleTemplate>[] = [
    {
      key: "name",
      header: "Nama Template",
      className: "w-[22%]",
      render: (template) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-800">{template.name}</p>
          {template.description && (
            <p className="truncate text-xs text-slate-500">
              {template.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "jabatan",
      header: "Jabatan",
      className: "w-[18%]",
      render: (template) => (
        <span className="text-slate-700">{template.jabatan.name}</span>
      ),
    },
    {
      key: "pattern",
      header: "Pola",
      className: "w-[12%]",
      render: (template) => (
        <div className="space-y-1">
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
            {patternLabel(template.pattern)}
          </span>
          <p className="text-xs text-slate-500">
            {template.mode === "GROUP_ROTATION"
              ? `Rotasi ${template.groups.length} grup`
              : modeLabel(template.mode)}
          </p>
        </div>
      ),
    },
    {
      key: "period",
      header: "Masa Berlaku",
      className: "w-[25%]",
      render: (template) => {
        const info = rangeSpan(template.startDate, template.endDate);
        return (
          <div>
            <p className="text-slate-600">
              <CalendarRange
                size={13}
                className="mr-1 inline align-[-2px] text-slate-400"
              />
              {formatRange(template.startDate, template.endDate)}
            </p>
            {info && <p className="text-xs text-slate-500">{info.days} hari</p>}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      className: "w-[10%]",
      render: (template) => (
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${template.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
        >
          {template.isActive ? "Aktif" : "Nonaktif"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      className: "w-[12%] text-center",
      render: (template) => (
        <TemplateActionCell
          template={template}
          onDetail={() => setDetailTarget(template)}
          onEdit={() => openEdit(template)}
          onToggle={() => setStatusTarget(template)}
          onDelete={() => setDeleteTarget(template)}
        />
      ),
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      {detailTarget ? (
        <TemplateCalendar
          key={detailTarget.id}
          template={detailTarget}
          onBack={() => setDetailTarget(null)}
          onEdit={() => openEdit(detailTarget)}
        />
      ) : (
        <>
          <div className="shrink-0">
            <Toolbar
              left={
                <Button size="md" className="!text-[13px]"  onClick={openCreate}>
                  <Plus size={14} />
                  Penugasan 
                </Button>
              }
              right={
                <>
                  <div className="relative">
                    <Button
                      variant="secondary"
                      onClick={() => setFilterOpen((value) => !value)}
                      aria-expanded={filterOpen}
                        className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                    >
                      <Filter size={14} />
        
                      {jabatanFilter && (
                        <span className="size-1.5 rounded-full bg-blue-600" />
                      )}
                    </Button>
                    {filterOpen && (
                      <div className="absolute right-0 top-full z-30 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                        <div className="mb-3 flex items-center justify-between">
                          <p className="text-sm font-semibold text-slate-800">
                            Filter Template
                          </p>
                          <button
                            type="button"
                            onClick={() => setFilterOpen(false)}
                            aria-label="Tutup filter"
                            className="rounded p-1 text-slate-400 hover:bg-slate-100"
                          >
                            <X size={15} />
                          </button>
                        </div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Jabatan
                        </label>
                        <select
                          value={jabatanFilter}
                          onChange={(event) => {
                            setJabatanFilter(event.target.value);
                            setPage(1);
                          }}
                          aria-label="Filter jabatan"
                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                          <option value="">Semua jabatan</option>
                          {jabatanOptions.map((item) => (
                            <option key={item.id} value={String(item.id)}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                        <div className="mt-3 flex justify-end">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setJabatanFilter("");
                              setPage(1);
                            }}
                          >
                            Reset
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => setFilterOpen(false)}
                          >
                            Terapkan
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
                    <Search
                      size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Cari template / jabatan..."
                      aria-label="Cari template"
              className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 !text-xs text-slate-700 outline-none placeholder:!text-xs placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => setRefreshKey((value) => value + 1)}
                    aria-label="Muat ulang"
                  >
                    <RefreshCw
                      size={14}
                      className={loading ? "animate-spin" : ""}
                    />
                  </Button>
                </>
              }
            />
          </div>

          <div className="min-h-0 flex-1">
            <DataTable
              columns={columns}
              rows={items}
              rowKey={(template) => template.id}
              loading={loading}
              loadingMessage="Memuat template..."
              emptyMessage={
                debouncedSearch
                  ? "Template tidak ditemukan."
                  : "Belum ada template jadwal. Buat template untuk menetapkan jadwal per jabatan."
              }
            />
          </div>

          <div className="shrink-0">
            <Pagination
              itemLabel="template"
              page={Math.min(page, meta.totalPages || 1)}
              totalPages={Math.max(meta.totalPages, 1)}
              total={meta.total}
              limit={limit}
              onPageChange={setPage}
              onLimitChange={(value) => {
                setLimit(value);
                setPage(1);
              }}
            />
          </div>
        </>
      )}

      <Modal
        open={formOpen}
        onClose={() => !saving && setCloseConfirmOpen(true)}
        fixedHeight
        height="h-[min(52rem,calc(100dvh-2rem))]"
        title={editing ? "Edit Template Jadwal" : "Buat Template Jadwal"}
        description="Ikuti 3 langkah berikut: info & masa berlaku, pengaturan shift, lalu review sebelum disimpan."
        width="max-w-5xl"
        closeDisabled={saving}
      >
        {formOpen && (
          <TemplateWizard
            form={form}
            setForm={setForm}
            editing={editing}
            saving={saving}
            jabatanName={selectedJabatan?.name ?? ""}
            jabatanField={
              <JabatanField
                required
                value={selectedJabatan}
                options={jabatanOptions}
                onChange={(item) => selectJabatanId(String(item.id))}
                onClear={() => selectJabatanId("")}
                onManage={() => setJabatanPickerOpen(true)}
                disabled={saving}
              />
            }
            onCancel={() => setCloseConfirmOpen(true)}
            onSave={(payload) => void handleSave(payload)}
          />
        )}
      </Modal>

      <Modal
        open={closeConfirmOpen}
        onClose={() => setCloseConfirmOpen(false)}
        title="Tutup form template?"
        description="Data yang sudah diisi pada form ini belum disimpan dan akan hilang jika ditutup."
        width="max-w-md"
      >
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setCloseConfirmOpen(false)}
          >
            Lanjut mengisi
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => {
              setCloseConfirmOpen(false);
              setFormOpen(false);
            }}
          >
            Ya, tutup
          </Button>
        </div>
      </Modal>

      <JabatanPickerModal
        open={jabatanPickerOpen}
        onClose={() => setJabatanPickerOpen(false)}
        selectedId={selectedJabatan?.id}
        onSelect={(item) => {
          selectJabatanId(String(item.id));
          setJabatanPickerOpen(false);
        }}
        onChanged={(event) => {
          void reloadJabatanOptions();
          if (
            event.type === "deleted" &&
            form.jabatanId === String(event.jabatan.id)
          ) {
            selectJabatanId("");
          }
          setRefreshKey((value) => value + 1);
        }}
      />

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => !saving && setStatusTarget(null)}
        title={
          statusTarget?.isActive ? "Nonaktifkan Template" : "Aktifkan Template"
        }
        width="max-w-md"
        closeDisabled={saving}
      >
        {statusTarget && (
          <div className="space-y-5">
            <p className="text-sm leading-6 text-slate-600">
              {statusTarget.isActive ? (
                <>
                  Pegawai jabatan{" "}
                  <strong className="text-slate-800">
                    {statusTarget.jabatan.name}
                  </strong>{" "}
                  tidak lagi mengikuti pola{" "}
                  <strong className="text-slate-800">
                    {statusTarget.name}
                  </strong>
                  ; tanggal tanpa penugasan manual menjadi kosong.
                </>
              ) : (
                <>
                  Template{" "}
                  <strong className="text-slate-800">
                    {statusTarget.name}
                  </strong>{" "}
                  akan kembali berlaku untuk jabatan {statusTarget.jabatan.name}
                  . Ditolak bila rentang bulannya bertabrakan dengan template
                  aktif lain.
                </>
              )}
            </p>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button
                variant="secondary"
                onClick={() => setStatusTarget(null)}
                disabled={saving}
              >
                Batal
              </Button>
              <Button
                variant={statusTarget.isActive ? "danger" : "primary"}
                onClick={() => void handleToggleStatus()}
                loading={saving}
              >
                {statusTarget.isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !saving && setDeleteTarget(null)}
        title="Hapus Template"
        width="max-w-md"
        closeDisabled={saving}
      >
        {deleteTarget && (
          <div className="space-y-5">
            <p className="text-sm leading-6 text-slate-600">
              Hapus template{" "}
              <strong className="text-slate-800">{deleteTarget.name}</strong>?
              Penugasan manual yang sudah dibuat tidak terpengaruh.
            </p>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button
                variant="secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={saving}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                onClick={() => void handleDelete()}
                loading={saving}
              >
                Ya, Hapus
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
