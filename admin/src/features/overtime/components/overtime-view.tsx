"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toErrorMessage } from "@/shared/api/api-client";
import { Button } from "@/shared/components/ui/button";
import { ConfirmDialog } from "@/shared/components/ui/confirm-dialog";
import { ListPage } from "@/shared/components/ui/list-page";
import { RefreshButton } from "@/shared/components/ui/refresh-button";
import { SearchInput } from "@/shared/components/ui/search-input";
import { formatDateID } from "@/shared/lib/dates";
import { useToast } from "@/shared/providers/toast-provider";
import { overtimeApi } from "@/features/overtime/api/overtime-api";
import { getOvertimeColumns } from "@/features/overtime/components/overtime-columns";
import { OvertimeFilter } from "@/features/overtime/components/overtime-filter";
import { OvertimeFormModal } from "@/features/overtime/components/overtime-form-modal";
import { useOvertimeList } from "@/features/overtime/hooks/use-overtime-list";
import type { OvertimeItem } from "@/features/overtime/types";

export function OvertimeView() {
  const { toast } = useToast();
  const list = useOvertimeList();
  const { meta } = list;
  const [formOpen, setFormOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<OvertimeItem | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const columns = getOvertimeColumns({ offset: (meta.page - 1) * meta.limit, onCancel: setCancelTarget });

  async function handleCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await overtimeApi.cancel(cancelTarget.id);
      toast({ type: "success", title: "Lembur dibatalkan" });
      setCancelTarget(null);
      list.reload();
    } catch (error) {
      toast({ type: "error", title: "Gagal membatalkan lembur", description: toErrorMessage(error) });
    } finally {
      setCancelling(false);
    }
  }

  function handleSaved() {
    setFormOpen(false);
    list.setPage(1);
    list.reload();
  }

  return (
    <ListPage
      list={list}
      columns={columns}
      rowKey={(row) => row.id}
      itemLabel="lembur"
      loadingMessage="Memuat data lembur..."
      emptyMessage="Belum ada data lembur."
      toolbarLeft={<Button onClick={() => setFormOpen(true)}><Plus size={17} />Tugaskan Lembur</Button>}
      toolbarRight={
        <>
          <OvertimeFilter list={list} />
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Cari pegawai..." />
          <RefreshButton loading={list.loading} onClick={list.reload} />
        </>
      }
    >
      <OvertimeFormModal open={formOpen} onClose={() => setFormOpen(false)} onSaved={handleSaved} />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Batalkan Lembur"
        description={cancelTarget ? `${cancelTarget.user.nama} · ${formatDateID(cancelTarget.date)} · ${cancelTarget.startTime}-${cancelTarget.endTime}` : undefined}
        confirmLabel="Batalkan Lembur"
        loading={cancelling}
        onConfirm={() => void handleCancel()}
        onCancel={() => !cancelling && setCancelTarget(null)}
      >
        Penugasan lembur ini akan dibatalkan dan tidak dihitung lagi. Tindakan ini tidak dapat diurungkan.
      </ConfirmDialog>
    </ListPage>
  );
}
