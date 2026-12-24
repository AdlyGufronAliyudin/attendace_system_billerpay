"use client";

import { useState } from "react";
import { FilterPopover, fieldLabelClass, selectClass } from "@/shared/components/ui/filter-popover";
import { ListPage } from "@/shared/components/ui/list-page";
import { RefreshButton } from "@/shared/components/ui/refresh-button";
import { SearchInput } from "@/shared/components/ui/search-input";
import { SegmentedTabs } from "@/shared/components/ui/segmented-tabs";
import { usePaginatedList } from "@/shared/hooks/use-paginated-list";
import { leaveApi } from "@/features/leave-requests/api/leave-api";
import { LeaveDetailModal } from "@/features/leave-requests/components/leave-detail-modal";
import { getLeaveRequestColumns } from "@/features/leave-requests/components/leave-columns";
import { leaveStatusOptions, leaveTypeOptions } from "@/features/leave-requests/types";
import type { LeaveItem } from "@/features/leave-requests/types";

const statusTabs: { value: string; label: string }[] = [...leaveStatusOptions, { value: "", label: "Semua" }];

export function LeaveRequestsView() {
  const list = usePaginatedList(leaveApi.list, { status: "PENDING", type: "" }, "Gagal memuat pengajuan izin");
  const [selected, setSelected] = useState<LeaveItem | null>(null);
  const columns = getLeaveRequestColumns({ offset: list.offset, onSelect: setSelected });

  return (
    <ListPage
      list={list}
      columns={columns}
      rowKey={(row) => row.id}
      itemLabel="pengajuan"
      loadingMessage="Memuat pengajuan izin..."
      emptyMessage={list.filters.status === "PENDING" ? "Tidak ada pengajuan izin yang menunggu." : "Pengajuan izin tidak ditemukan."}
      toolbarLeft={
        <SegmentedTabs options={statusTabs} value={list.filters.status} onChange={(status) => list.updateFilters({ status })} />
      }
      toolbarRight={
        <>
          <FilterPopover title="Filter Izin" active={Boolean(list.filters.type)} onReset={() => list.updateFilters({ type: "" })}>
            <label className={fieldLabelClass}>Jenis izin
              <select value={list.filters.type} onChange={(event) => list.updateFilters({ type: event.target.value })} className={selectClass}>
                <option value="">Semua jenis</option>
                {leaveTypeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
          </FilterPopover>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Cari pegawai..." />
          <RefreshButton loading={list.loading} onClick={list.reload} />
        </>
      }
    >
      <LeaveDetailModal leave={selected} onClose={() => setSelected(null)} onReviewed={() => { setSelected(null); list.reload(); }} />
    </ListPage>
  );
}
