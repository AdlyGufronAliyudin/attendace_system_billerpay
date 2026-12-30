import { ArrowLeftRight, CalendarPlus, Clock3, FileCheck2 } from "lucide-react";
import { fieldLabelClass, selectClass } from "@/shared/components/ui/filter-popover";
import { Toolbar } from "@/shared/components/ui/toolbar";
import type { TableMode } from "@/features/schedules/components/overview-schedule-table";
import type { JabatanLite } from "@/features/shift-templates/types";

export function ScheduleOverviewToolbar({
  viewMode,
  onViewModeChange,
  selectedDate,
  onDateChange,
  jabatanId,
  onJabatanChange,
  jabatan,
  filterActive,
  onResetFilters,
  search,
  onSearchChange,
  onAssignShift,
  onAssignOvertime,
  onAddLeave,
  onSwap,
  onRefresh,
  refreshing,
}: {
  viewMode: TableMode;
  onViewModeChange: (mode: TableMode) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  jabatanId: string;
  onJabatanChange: (value: string) => void;
  jabatan: JabatanLite[];
  filterActive: boolean;
  onResetFilters: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  onAssignShift: () => void;
  onAssignOvertime: () => void;
  onAddLeave: () => void;
  onSwap: () => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  return (
    <Toolbar
      actions={[
        { label: "Tugaskan Shift", icon: <CalendarPlus size={14} />, onClick: onAssignShift },
        { label: "Tugaskan Lembur", icon: <Clock3 size={14} />, variant: "secondary", onClick: onAssignOvertime },
        { label: "Tambah Izin", icon: <FileCheck2 size={14} />, variant: "secondary", onClick: onAddLeave },
        { label: "Tukar Shift", icon: <ArrowLeftRight size={14} />, variant: "secondary", onClick: onSwap },
      ]}
      tabs={{
        options: [{ value: "month", label: "Satu bulan" }, { value: "week", label: "Per minggu" }],
        value: viewMode,
        onChange: (value) => onViewModeChange(value as TableMode),
      }}
      filter={{
        title: "Filter Jadwal",
        active: filterActive,
        onReset: onResetFilters,
        content: (
          <>
            {viewMode === "week" && (
              <label className={fieldLabelClass}>Tanggal jadwal
                <input type="date" value={selectedDate} onChange={(event) => event.target.value && onDateChange(event.target.value)} className={selectClass} />
              </label>
            )}
            <label className={fieldLabelClass}>Jabatan
              <select value={jabatanId} onChange={(event) => onJabatanChange(event.target.value)} className={selectClass}>
                <option value="">Semua jabatan</option>
                {jabatan.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}
              </select>
            </label>
          </>
        ),
      }}
      search={{ value: search, onChange: onSearchChange, placeholder: "Cari pegawai..." }}
      refresh={{ loading: refreshing, onClick: onRefresh }}
    />
  );
}
