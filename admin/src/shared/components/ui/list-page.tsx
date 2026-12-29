import type { ReactNode } from "react";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { Pagination } from "@/shared/components/ui/pagination";
import { Toolbar, type ToolbarProps } from "@/shared/components/ui/toolbar";
import type { PageMeta } from "@/shared/hooks/use-paginated-list";

type TableProps<T> =
  /** Tabel standar dibangun dari kolom. */
  | { columns: DataTableColumn<T>[]; rowKey: (row: T) => number; loadingMessage: string; emptyMessage: string }
  /** Atau komponen tabel milik feature. */
  | { table: ReactNode };

type Props<T> = TableProps<T> & {
  list: { items: T[]; meta: PageMeta; limit: number; loading: boolean; setPage: (page: number) => void; changeLimit: (limit: number) => void };
  itemLabel: string;
  toolbar: ToolbarProps;
  /** Konten tambahan di antara toolbar dan tabel. */
  banner?: ReactNode;
  /** Modal dan dialog milik halaman. */
  children?: ReactNode;
};

/** Kerangka halaman daftar: toolbar, tabel, paginasi. */
export function ListPage<T>(props: Props<T>) {
  const { list, itemLabel, toolbar, banner, children } = props;
  return (
    <section className="flex h-(--page-height) min-h-[300px] flex-col gap-4">
      <div className="shrink-0"><Toolbar {...toolbar} /></div>
      {banner}
      <div className="min-h-0 flex-1">
        {"columns" in props
          ? <DataTable columns={props.columns} rows={list.items} rowKey={props.rowKey} loading={list.loading} loadingMessage={props.loadingMessage} emptyMessage={props.emptyMessage} />
          : props.table}
      </div>
      <div className="shrink-0">
        <Pagination itemLabel={itemLabel} page={list.meta.page} totalPages={list.meta.totalPages} total={list.meta.total} limit={list.limit} onPageChange={list.setPage} onLimitChange={list.changeLimit} />
      </div>
      {children}
    </section>
  );
}
