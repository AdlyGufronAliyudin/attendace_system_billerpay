import type { ReactNode } from "react";
import { Button } from "@/shared/components/ui/button";
import { FilterPopover } from "@/shared/components/ui/filter-popover";
import { PeriodFilter } from "@/shared/components/ui/period-filter";
import type { PeriodRange } from "@/shared/components/ui/period-filter";
import { RefreshButton } from "@/shared/components/ui/refresh-button";
import { SearchInput } from "@/shared/components/ui/search-input";
import { SegmentedTabs } from "@/shared/components/ui/segmented-tabs";

export type ToolbarAction = {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  disabled?: boolean;
  hidden?: boolean;
};

/** Semua properti opsional: elemen hanya tampil jika diisi. */
export type ToolbarProps = {
  actions?: ToolbarAction[];
  tabs?: { options: { value: string; label: string }[]; value: string; onChange: (value: string) => void };
  period?: { value: PeriodRange; onChange: (value: PeriodRange) => void };
  filter?: { title: string; active: boolean; onReset: () => void; width?: string; content: ReactNode };
  search?: { value: string; onChange: (value: string) => void; placeholder: string };
  refresh?: { loading: boolean; onClick: () => void };
  /** Elemen khusus tambahan di sisi kiri / kanan. */
  left?: ReactNode;
  right?: ReactNode;
};

export function Toolbar({ actions, tabs, period, filter, search, refresh, left, right }: ToolbarProps) {
  return (
    <div className="flex flex-col gap-3 text-xs sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {left}
        {actions?.filter((action) => !action.hidden).map((action) => (
          <Button key={action.label} variant={action.variant} disabled={action.disabled} onClick={action.onClick} className="min-h-8">
            {action.icon}
            {action.label}
          </Button>
        ))}
        {tabs && <SegmentedTabs {...tabs} />}
        {period && <PeriodFilter {...period} />}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
        {right}
        {filter && (
          <FilterPopover title={filter.title} active={filter.active} onReset={filter.onReset} width={filter.width}>
            {filter.content}
          </FilterPopover>
        )}
        {search && <SearchInput {...search} />}
        {refresh && <RefreshButton {...refresh} />}
      </div>
    </div>
  );
}
