"use client";

import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { LoadingSpinner } from "@/shared/components/ui/loading-spinner";
import { Modal } from "@/shared/components/ui/modal";
import { EmployeeForm } from "@/features/employees/components/employee-form";
import { useEmployee } from "@/features/employees/hooks/use-employee";

type Props = {
  onSaved: (id: number) => void;
  onClose: () => void;
};

export function EmployeeFormModal({ employeeId, onSaved, onClose }: Props & { employeeId?: number }) {
  // Hanya dipanggil dengan id valid saat mode ubah.
  const { employee, loading, error } = useEmployee(employeeId ?? 0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isEdit = employeeId !== undefined;

  const requestClose = () => {
    if (dirty) setConfirmOpen(true);
    else onClose();
  };

  return (
    <>
      <Modal
        open
        onClose={requestClose}
        title={isEdit ? "Ubah Data Pegawai" : "Tambah Pegawai"}
        width="max-w-4xl"
        closeDisabled={saving}
      >


        {isEdit && !employee ? (
          <div className="flex flex-1 items-center justify-center">
            {loading ? <LoadingSpinner /> : <p className="text-sm text-slate-500">{error ?? "Pegawai tidak ditemukan."}</p>}
          </div>
        ) : (
          <EmployeeForm employee={employee ?? undefined} onSaved={onSaved} onCancel={requestClose} onDirty={() => setDirty(true)} onSavingChange={setSaving} />
        )}
      </Modal>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Buang perubahan?" width="max-w-md">
        <div className="space-y-5">
          <p className="text-sm text-slate-600">Perubahan yang belum disimpan akan hilang.</p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Lanjut mengisi</Button>
            <Button variant="danger" onClick={onClose}>Buang perubahan</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
