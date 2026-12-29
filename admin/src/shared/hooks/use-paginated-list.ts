"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toErrorMessage } from "@/shared/api/api-client";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-search";
import { useToast } from "@/shared/providers/toast-provider";

export type PageMeta = { page: number; limit: number; total: number; totalPages: number };
type ListQuery<F> = F & { page: number; limit: number; search: string };

/** State standar halaman daftar: pencarian, filter, paginasi, muat ulang. */
export function usePaginatedList<T, F extends object>(
  /** Harus referensi stabil (mis. method dari objek api). */
  fetcher: (query: ListQuery<F>) => Promise<{ data: T[]; meta: PageMeta }>,
  initialFilters: F | (() => F),
  errorTitle: string,
) {
  const { toast } = useToast();
  const [defaults] = useState(initialFilters);
  const [filters, setFilters] = useState(defaults);
  const [items, setItems] = useState<T[]>([]);
  const [meta, setMeta] = useState<PageMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const debouncedSearch = useDebouncedValue(search, () => setPage(1));

  const requestId = useRef(0);

  const load = useCallback(async () => {
    const current = ++requestId.current;
    setLoading(true);
    try {
      const result = await fetcher({ ...filters, page, limit, search: debouncedSearch });
      if (current !== requestId.current) return;
      setItems(result.data);
      setMeta(result.meta);
    } catch (error) {
      if (current !== requestId.current) return;
      toast({ type: "error", title: errorTitle, description: toErrorMessage(error, "Periksa koneksi API.") });
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [fetcher, filters, page, limit, debouncedSearch, errorTitle, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  return {
    items, meta, loading, search, setSearch, filters, limit, setPage,
    offset: (meta.page - 1) * meta.limit,
    updateFilters(patch: Partial<F>) { setFilters((current) => ({ ...current, ...patch })); setPage(1); },
    resetFilters() { setFilters(defaults); setPage(1); },
    changeLimit(value: number) { setLimit(value); setPage(1); },
    reload() { setRefreshKey((value) => value + 1); },
  };
}
