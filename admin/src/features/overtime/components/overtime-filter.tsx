import { FilterPopover, fieldLabelClass, selectClass } from "@/shared/components/ui/filter-popover";
import type { useOvertimeList } from "@/features/overtime/hooks/use-overtime-list";

export function OvertimeFilter({ list }: { list: ReturnType<typeof useOvertimeList> }) {
  const { filters, updateFilters } = list;
  return (
    <FilterPopover title="Filter Lembur" active={Object.values(filters).some(Boolean)} onReset={list.resetFilters}>
      <label className={fieldLabelClass}>Status
        <select value={filters.status} onChange={(event) => updateFilters({ status: event.target.value })} className={selectClass}>
          <option value="">Semua status</option><option value="ASSIGNED">Ditugaskan</option><option value="CANCELLED">Dibatalkan</option>
        </select>
      </label>
      <label className={fieldLabelClass}>Dari tanggal
        <input type="date" value={filters.startDate} max={filters.endDate || undefined} onChange={(event) => updateFilters({ startDate: event.target.value })} className={selectClass} />
      </label>
      <label className={fieldLabelClass}>Sampai tanggal
        <input type="date" value={filters.endDate} min={filters.startDate || undefined} onChange={(event) => updateFilters({ endDate: event.target.value })} className={selectClass} />
      </label>
    </FilterPopover>
  );
}
