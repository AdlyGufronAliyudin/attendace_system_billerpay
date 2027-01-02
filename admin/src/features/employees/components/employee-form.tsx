"use client";

import { Button } from "@/shared/components/ui/button";
import { JabatanPickerModal } from "@/features/jabatan/components/jabatan-picker-modal";
import { scroll } from "@/features/employees/utils/employee-form-state";
import { PhotoSection } from "@/features/employees/components/form/photo-section";
import { IdentitySection } from "@/features/employees/components/form/identity-section";
import { PersonalSection } from "@/features/employees/components/form/personal-section";
import { AddressSection } from "@/features/employees/components/form/address-section";
import { DocumentsSection } from "@/features/employees/components/form/documents-section";
import { AccountSection } from "@/features/employees/components/form/account-section";
import { CreatedAccountModal } from "@/features/employees/components/form/created-account-modal";
import { useEmployeeForm } from "@/features/employees/hooks/use-employee-form";
import type { EmployeeFormProps } from "@/features/employees/hooks/use-employee-form";

export function EmployeeForm(props: EmployeeFormProps) {
  const ctrl = useEmployeeForm(props);
  const {
    isEdit,
    form,
    saving,
    manageJabatanOpen,
    setManageJabatanOpen,
    handleJabatanChanged,
    handleSubmit,
    onCancel,
  } = ctrl;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Area scroll khusus di dalam kontainer elemen input */}
      <div
        className={`max-h-[60vh] overflow-auto rounded-lg border border-slate-100 p-4 space-y-8 ${scroll}`}
      >
        <div className="flex gap-8">
          <PhotoSection ctrl={ctrl} />
          <div className="min-w-0 flex-1">
            <IdentitySection ctrl={ctrl} />
          </div>
        </div>

        <PersonalSection ctrl={ctrl} />

        <AddressSection ctrl={ctrl} />

        <AccountSection ctrl={ctrl} />

        <DocumentsSection ctrl={ctrl} />
      </div>

      {/* Tombol tetap diam di bawah area scroll */}
      <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 pt-4">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={saving}
        >
          Batal
        </Button>
        <Button type="submit" loading={saving}>
          {isEdit ? "Simpan" : "Tambah"}
        </Button>
      </div>

      <JabatanPickerModal
        open={manageJabatanOpen}
        onClose={() => setManageJabatanOpen(false)}
        selectedId={form.jabatan?.id}
        onChanged={handleJabatanChanged}
      />

      <CreatedAccountModal ctrl={ctrl} />
    </form>
  );
}
