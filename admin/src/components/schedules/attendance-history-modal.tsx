"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { endOfMonth, formatDateID, parseISODate, startOfMonth, toISODate } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { PeriodFilter } from "@/components/reports/period-filter";
import type { PeriodRange } from "@/components/reports/period-filter";
import { attendanceStatusLabel, attendanceStatusVariant, formatTimeID } from "@/components/reports/types";
import type { AttendanceReportItem, AttendanceReportResponse } from "@/components/reports/types";
import { useToast } from "@/providers/toast-provider";

const EMPTY_META = { page: 1, limit: 10, total: 0, totalPages: 1 };
const selectClass = "h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

/** Rentang awal modal = bulan yang sedang ditampilkan di kalender, agar tabel selaras dengan kalender. */
function monthRange(month: string): PeriodRange {
  const anchor = parseISODate(`${month}-01`);
  return { startDate: toISODate(startOfMonth(anchor)), endDate: toISODate(endOfMonth(anchor)) };
}

function formatDuration(checkInAt: string, checkOutAt: string | null) {
  if (!checkOutAt) return "-";
  const minutes = Math.max(0, Math.round((new Date(checkOutAt).getTime() - new Date(checkInAt).getTime()) / 60000));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours === 0 ? `${rest} menit` : rest === 0 ? `${hours} jam` : `${hours} jam ${rest} menit`;
}

/** Riwayat kehadiran satu pegawai dalam bentuk tabel, dengan filter periode & status serta paginasi dari server. */
export function AttendanceHistoryModal({
  open,
  userId,
  userName,
  month,
  onClose,
}: {
  open: boolean;
  userId: number | null;
  userName: string;
  month: string;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [range, setRange] = useState<PeriodRange>(() => monthRange(month));
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [items, setItems] = useState<AttendanceReportItem[]>([]);
  const [meta, setMeta] = useState(EMPTY_META);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);

  // Setiap kali dibuka ulang, kembalikan filter ke bulan kalender yang sedang aktif.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setRange(monthRange(month));
      setStatus("");
      setPage(1);
    }
  }

  const load = useCallback(async () => {
    if (!open || !userId) return;
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit), startDate: range.startDate, endDate: range.endDate, userId: String(userId) });
    if (status) params.set("status", status);
    try {
      const response = await apiFetch(`/reports/attendance?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as AttendanceReportResponse;
      setItems(body.data);
      setMeta(body.meta);
    } catch (error) {
      toast({ type: "error", title: "Gagal memuat riwayat kehadiran", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
    }
  }, [open, userId, page, limit, range, status, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  const columns: DataTableColumn<AttendanceReportItem>[] = [
    { key: "no", header: "No", width: 56, render: (_row, index) => <span className="tabular-nums text-slate-500">{(meta.page - 1) * meta.limit + index + 1}</span> },
    {
      key: "date",
      header: "Tanggal",
      width: 150,
      render: (row) => <span className="font-medium text-slate-700">{formatDateID(row.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>,
    },
    {
      key: "shift",
      header: "Shift",
      width: 170,
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.shift.color }} />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-700">{row.shift.name}</p>
            <p className="text-[11px] tabular-nums text-slate-500">{row.shift.startTime}–{row.shift.endTime}</p>
          </div>
        </div>
      ),
    },
    { key: "in", header: "Masuk", width: 80, render: (row) => <span className="tabular-nums text-slate-600">{formatTimeID(row.checkInAt)}</span> },
    { key: "out", header: "Pulang", width: 80, render: (row) => <span className="tabular-nums text-slate-600">{row.checkOutAt ? formatTimeID(row.checkOutAt) : "-"}</span> },
    { key: "duration", header: "Durasi", width: 110, render: (row) => <span className="tabular-nums text-slate-600">{formatDuration(row.checkInAt, row.checkOutAt)}</span> },
    {
      key: "status",
      header: "Status",
      width: 120,
      render: (row) => (
        <div>
          <Badge variant={attendanceStatusVariant[row.status]}>{attendanceStatusLabel[row.status]}</Badge>
          {row.status === "LATE" && <p className="mt-0.5 text-[11px] text-slate-500">{row.lateMinutes} menit</p>}
        </div>
      ),
    },
    { key: "score", header: "Skor", width: 70, className: "text-right", render: (row) => <span className="font-semibold tabular-nums text-slate-700">{row.score}</span> },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Riwayat Kehadiran"
      description={`${userName} · ${formatDateID(range.startDate)} – ${formatDateID(range.endDate)}`}
      width="max-w-4xl"
      fixedHeight
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
          <PeriodFilter value={range} onChange={(value) => { setRange(value); setPage(1); }} />
          <div className="flex items-center gap-2">
            <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter status" className={selectClass}>
              <option value="">Semua status</option>
              <option value="ON_TIME">Tepat Waktu</option>
              <option value="LATE">Terlambat</option>
            </select>
            <Button variant="secondary" onClick={() => setRefreshKey((value) => value + 1)} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>
          </div>
        </div>

        <div className="min-h-0 flex-1">
          <DataTable columns={columns} rows={items} rowKey={(row) => row.id} loading={loading} loadingMessage="Memuat riwayat kehadiran..." emptyMessage="Tidak ada data kehadiran pada periode ini." />
        </div>

        <div className="shrink-0">
          <Pagination itemLabel="kehadiran" page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={limit} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />
        </div>
      </div>
    </Modal>
  );
}
