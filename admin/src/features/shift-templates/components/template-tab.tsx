"use client";

import { selectClass } from "@/shared/components/ui/filter-popover";
import { CalendarRange, Plus } from "lucide-react";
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
import type {
  JabatanLite,
  ScheduleTemplate,
} from "@/features/shift-templates/types";
import { TemplateActionCell } from "@/features/shift-templates/components/template-action-cell";
import { useTemplateTab } from "@/features/shift-templates/hooks/use-template-tab";

export function TemplateTab({ jabatan }: { jabatan: JabatanLite[] }) {
  const {
    items,
    meta,
    page,
    setPage,
    limit,
    setLimit,
    search,
    setSearch,
    debouncedSearch,
    jabatanFilter,
    setJabatanFilter,
    loading,
    setRefreshKey,
    formOpen,
    setFormOpen,
    editing,
    form,
    setForm,
    saving,
    statusTarget,
    setStatusTarget,
    deleteTarget,
    setDeleteTarget,
    detailTarget,
    setDetailTarget,
    jabatanPickerOpen,
    setJabatanPickerOpen,
    closeConfirmOpen,
    setCloseConfirmOpen,
    jabatanOptions,
    reloadJabatanOptions,
    selectJabatanId,
    openCreate,
    openEdit,
    selectedJabatan,
    handleSave,
    handleToggleStatus,
    handleDelete,
    patternLabel,
    modeLabel,
  } = useTemplateTab(jabatan);

    const columns: DataTableColumn<ScheduleTemplate>[] = [
    {
      key: "no",
      header: "No",
      className: "w-[2%] tabular-nums",
      render: (_row, index) => (page - 1) * limit + index + 1,
    },
    {
      key: "name",
      header: "Nama Template",
      className: "w-[46%]",
      render: (template) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-800" title={template.name}>
            {template.name}
          </p>
          {template.description && (
            <p
              className="truncate text-xs text-slate-500"
              title={template.description}
            >
              {template.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "jabatan",
      header: "Jabatan",
      className: "w-[13%] whitespace-nowrap",
      render: (template) => (
        <span className="text-slate-700">{template.jabatan.name}</span>
      ),
    },
    {
      key: "pattern",
      header: "Pola",
      className: "w-[9%] whitespace-nowrap",
      render: (template) => (
        <span className="text-xs text-slate-500">
          {template.mode === "GROUP_ROTATION"
            ? `Rotasi ${template.groups.length} grup`
            : modeLabel(template.mode)}
        </span>
      ),
    },
    {
      key: "period",
      header: "Masa Berlaku",
      className: "w-[16%] whitespace-nowrap",
      render: (template) => {
        const info = rangeSpan(template.startDate, template.endDate);
        return (
          <div>
            <p className="text-slate-600">
              <CalendarRange
                size={13}
                className="mr-1.5 inline align-[-2px] text-slate-500"
              />
              {formatRange(template.startDate, template.endDate)}
            </p>
            {info && (
              <p className="pl-5 text-xs text-slate-500">{info.days} hari</p>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      className: "w-[8%] whitespace-nowrap",
      render: (template) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
            template.isActive
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          {template.isActive ? "Aktif" : "Nonaktif"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      className: "w-[4%] text-center",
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
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden">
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
              actions={[
                {
                  label: "Template",
                  icon: <Plus size={14} />,
                  onClick: openCreate,
                },
              ]}
              filter={{
                title: "Filter Template",
                width: "w-60",
                active: Boolean(jabatanFilter),
                onReset: () => {
                  setJabatanFilter("");
                  setPage(1);
                },
                content: (
                  <div>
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
                      className={selectClass}
                    >
                      <option value="">Semua jabatan</option>
                      {jabatanOptions.map((item) => (
                        <option key={item.id} value={String(item.id)}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ),
              }}
              search={{
                value: search,
                onChange: setSearch,
                placeholder: "Cari template / jabatan...",
              }}
              refresh={{
                loading,
                onClick: () => setRefreshKey((value) => value + 1),
              }}
            />
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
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
