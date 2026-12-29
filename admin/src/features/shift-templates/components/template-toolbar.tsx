import { Plus } from "lucide-react";
import { fieldLabelClass, selectClass } from "@/shared/components/ui/filter-popover";
import { Toolbar } from "@/shared/components/ui/toolbar";
import type { JabatanLite } from "@/features/shift-templates/types";

export function TemplateToolbar({
  search,
  onSearchChange,
  jabatanId,
  onJabatanChange,
  jabatanOptions,
  onAdd,
  onRefresh,
  refreshing,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  jabatanId: string;
  onJabatanChange: (value: string) => void;
  jabatanOptions: JabatanLite[];
  onAdd: () => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  return (
    <Toolbar
      actions={[{ label: "Template", icon: <Plus size={14} />, onClick: onAdd }]}
      filter={{
        title: "Filter Template",
        active: Boolean(jabatanId),
        onReset: () => onJabatanChange(""),
        content: (
          <label className={fieldLabelClass}>Jabatan
            <select value={jabatanId} onChange={(event) => onJabatanChange(event.target.value)} className={selectClass}>
              <option value="">Semua jabatan</option>
              {jabatanOptions.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}
            </select>
          </label>
        ),
      }}
      search={{ value: search, onChange: onSearchChange, placeholder: "Cari template / jabatan..." }}
      refresh={{ loading: refreshing, onClick: onRefresh }}
    />
  );
}
