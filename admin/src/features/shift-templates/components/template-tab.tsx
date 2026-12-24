"use client";

import { CalendarRange, Filter, Plus, RefreshCw, Search, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { Pagination } from "@/shared/components/ui/pagination";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { Toolbar } from "@/shared/components/ui/toolbar";
import { JabatanField } from "@/features/jabatan/components/jabatan-field";
import { JabatanPickerModal } from "@/features/jabatan/components/jabatan-picker-modal";
import { TemplateCalendar } from "@/features/shift-templates/components/template-calendar";
import { TemplateWizard } from "@/features/shift-templates/components/template-wizard";
import { formatRange, rangeSpan } from "@/features/shift-templates/types";
import type { JabatanLite, ScheduleTemplate } from "@/features/shift-templates/types";
import { TemplateActionCell } from "@/features/shift-templates/components/template-action-cell";
import { useTemplateTab } from "@/features/shift-templates/hooks/use-template-tab";

export function TemplateTab({ jabatan }: { jabatan: JabatanLite[] }) {
  const { items, meta, page, setPage, limit, setLimit, search, setSearch, debouncedSearch, jabatanFilter, setJabatanFilter, filterOpen, setFilterOpen, loading, setRefreshKey, formOpen, setFormOpen, editing, form, setForm, saving, statusTarget, setStatusTarget, deleteTarget, setDeleteTarget, detailTarget, setDetailTarget, jabatanPickerOpen, setJabatanPickerOpen, closeConfirmOpen, setCloseConfirmOpen, jabatanOptions, reloadJabatanOptions, selectJabatanId, openCreate, openEdit, selectedJabatan, handleSave, handleToggleStatus, handleDelete, patternLabel, modeLabel } = useTemplateTab(jabatan);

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
