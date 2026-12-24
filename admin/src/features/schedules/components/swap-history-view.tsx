"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { ListPage } from "@/shared/components/ui/list-page";
import { RefreshButton } from "@/shared/components/ui/refresh-button";
import { SearchInput } from "@/shared/components/ui/search-input";
import { usePaginatedList } from "@/shared/hooks/use-paginated-list";
import { formatDateID, formatDateTimeID } from "@/shared/lib/dates";
import { schedulesApi } from "@/features/schedules/api/schedules-api";
import { SwapModal } from "@/features/schedules/components/swap-modal";
import type { SwapLog } from "@/features/schedules/types";

function Person({ name, code, date }: { name: string; code: string; date: string }) {
  return (
    <div>
      <p className="font-medium text-slate-700">{name}</p>
      <p className="text-xs text-slate-500">{code} · {formatDateID(date)}</p>
    </div>
  );
}

export function SwapHistoryView() {
  const list = usePaginatedList(schedulesApi.listSwaps, {}, "Gagal memuat riwayat");
  const [modalOpen, setModalOpen] = useState(false);

  const columns: DataTableColumn<SwapLog>[] = [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => list.offset + index + 1 },
    { key: "time", header: "Waktu", className: "w-[16%]", render: (row) => <span className="text-slate-600">{formatDateTimeID(row.createdAt)}</span> },
    { key: "a", header: "Jadwal 1", className: "w-[22%]", render: (row) => <Person name={row.userA.nama} code={row.userA.employeeCode} date={row.dateA} /> },
    { key: "b", header: "Jadwal 2", className: "w-[22%]", render: (row) => <Person name={row.userB.nama} code={row.userB.employeeCode} date={row.dateB} /> },
    { key: "by", header: "Dilakukan oleh", className: "w-[15%]", render: (row) => <span className="text-slate-600">{row.performedBy.nama}</span> },
    { key: "note", header: "Catatan", className: "w-[20%]", render: (row) => <span className="text-slate-500">{row.note ?? "-"}</span> },
  ];

  return (
    <ListPage
      list={list}
      columns={columns}
      rowKey={(row) => row.id}
      itemLabel="riwayat"
      loadingMessage="Memuat riwayat tukar jadwal..."
      emptyMessage="Belum ada riwayat tukar jadwal."
      toolbarLeft={<Button onClick={() => setModalOpen(true)}><ArrowLeftRight size={16} />Tukar Jadwal</Button>}
      toolbarRight={
        <>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Cari nama / kode pegawai..." />
          <RefreshButton loading={list.loading} onClick={list.reload} />
        </>
      }
    >
      <SwapModal open={modalOpen} onClose={() => setModalOpen(false)} onSaved={() => { setModalOpen(false); list.setPage(1); list.reload(); }} />
    </ListPage>
  );
}
