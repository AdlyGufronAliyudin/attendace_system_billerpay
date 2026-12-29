"use client";

import { Pagination } from "@/shared/components/ui/pagination";
import { TemplateCalendar } from "@/features/shift-templates/components/template-calendar";
import { TemplateDialogs } from "@/features/shift-templates/components/template-dialogs";
import { TemplateTable } from "@/features/shift-templates/components/template-table";
import { TemplateToolbar } from "@/features/shift-templates/components/template-toolbar";
import { useTemplateTab } from "@/features/shift-templates/hooks/use-template-tab";
import type { JabatanLite } from "@/features/shift-templates/types";

export function TemplateTab({ jabatan }: { jabatan: JabatanLite[] }) {
  const state = useTemplateTab(jabatan);
  const { items, meta, page, setPage, limit, setLimit, search, setSearch, debouncedSearch, jabatanFilter, setJabatanFilter, loading, setRefreshKey, detailTarget, setDetailTarget, setStatusTarget, setDeleteTarget, jabatanOptions, openCreate, openEdit } = state;

  return (
    <>
      {detailTarget ? (
        <TemplateCalendar key={detailTarget.id} template={detailTarget} onBack={() => setDetailTarget(null)} onEdit={() => openEdit(detailTarget)} />
      ) : (
        <>
          <div className="shrink-0">
            <TemplateToolbar
              search={search}
              onSearchChange={setSearch}
              jabatanId={jabatanFilter}
              onJabatanChange={(value) => { setJabatanFilter(value); setPage(1); }}
              jabatanOptions={jabatanOptions}
              onAdd={openCreate}
              onRefresh={() => setRefreshKey((value) => value + 1)}
              refreshing={loading}
            />
          </div>

          <div className="min-h-0 flex-1">
            <TemplateTable
              templates={items}
              loading={loading}
              offset={(page - 1) * limit}
              emptyMessage={debouncedSearch ? "Template tidak ditemukan." : "Belum ada template jadwal. Buat template untuk menetapkan jadwal per jabatan."}
              onDetail={setDetailTarget}
              onEdit={openEdit}
              onToggleStatus={setStatusTarget}
              onDelete={setDeleteTarget}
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
              onLimitChange={(value) => { setLimit(value); setPage(1); }}
            />
          </div>
        </>
      )}

      <TemplateDialogs state={state} />
    </>
  );
}
