"use client";

import { useState } from "react";
import { fieldLabelClass, selectClass } from "@/shared/components/ui/filter-popover";
import { ListPage } from "@/shared/components/ui/list-page";
import { usePaginatedList } from "@/shared/hooks/use-paginated-list";
import { leaveApi } from "@/features/leave-requests/api/leave-api";
import { LeaveDetailModal } from "@/features/leave-requests/components/leave-detail-modal";
import { currentMonthRange } from "@/shared/components/ui/period-filter";
import { getLeaveHistoryColumns } from "@/features/leave-requests/components/leave-columns";
import { leaveStatusOptions, leaveTypeOptions } from "@/features/leave-requests/types";
import type { LeaveItem } from "@/features/leave-requests/types";

const typeTabs: { value: string; label: string }[] = [{ value: "", label: "Semua" }, ...leaveTypeOptions];

export function LeaveHistoryView() {
  const list = usePaginatedList(leaveApi.list, () => ({ ...currentMonthRange(), type: "", status: "" }), "Gagal memuat riwayat izin");
  const [selected, setSelected] = useState<LeaveItem | null>(null);
  const columns = getLeaveHistoryColumns({ offset: list.offset, onSelect: setSelected });

  return (
    <ListPage
      list={list}
      columns={columns}
      rowKey={(row) => row.id}
      itemLabel="pengajuan"
      loadingMessage="Memuat riwayat izin..."
      emptyMessage={"Riwayat izin dan sakit tidak ditemukan pada periode ini."}
      toolbar={{
        tabs: { options: typeTabs, value: list.filters.type, onChange: (type) => list.updateFilters({ type }) },
        period: { value: list.filters, onChange: ({ startDate, endDate }) => list.updateFilters({ startDate, endDate }) },
        filter: {
          title: "Filter Izin",
          active: Boolean(list.filters.status),
          onReset: () => list.updateFilters({ status: "" }),
          content: (
            <>
            <label className={fieldLabelClass}>Status pengajuan
              <select value={list.filters.status} onChange={(event) => list.updateFilters({ status: event.target.value })} className={selectClass}>
                <option value="">Semua status</option>
                {leaveStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            </>
          ),
        },
        search: { value: list.search, onChange: list.setSearch, placeholder: "Cari pegawai..." },
        refresh: { loading: list.loading, onClick: list.reload },
      }}
    >
      <LeaveDetailModal leave={selected} onClose={() => setSelected(null)} onReviewed={() => { setSelected(null); list.reload(); }} />
    </ListPage>
  );
}
