import type { ReactNode } from "react";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { Pagination } from "@/shared/components/ui/pagination";
import { Toolbar, type ToolbarProps } from "@/shared/components/ui/toolbar";
import type { PageMeta } from "@/shared/hooks/use-paginated-list";

type Props<T> = {
  list: { items: T[]; meta: PageMeta; limit: number; loading: boolean; setPage: (page: number) => void; changeLimit: (limit: number) => void };
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => number;
  itemLabel: string;
  loadingMessage: string;
  emptyMessage: string;
  toolbar: ToolbarProps;
  /** Konten tambahan di antara toolbar dan tabel. */
  banner?: ReactNode;
  /** Modal dan dialog milik halaman. */
  children?: ReactNode;
};

/** Kerangka halaman daftar: toolbar, tabel, paginasi. */
export function ListPage<T>({ list, columns, rowKey, itemLabel, loadingMessage, emptyMessage, toolbar, banner, children }: Props<T>) {
  return (
    <section className="flex h-(--page-height) min-h-[300px] flex-col gap-4">
      <div className="shrink-0"><Toolbar {...toolbar} /></div>
      {banner}
      <div className="min-h-0 flex-1">
        <DataTable columns={columns} rows={list.items} rowKey={rowKey} loading={list.loading} loadingMessage={loadingMessage} emptyMessage={emptyMessage} />
      </div>
      <div className="shrink-0">
        <Pagination itemLabel={itemLabel} page={list.meta.page} totalPages={list.meta.totalPages} total={list.meta.total} limit={list.limit} onPageChange={list.setPage} onLimitChange={list.changeLimit} />
      </div>
      {children}
    </section>
  );
}
