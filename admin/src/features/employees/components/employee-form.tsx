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
  const { isEdit, form, saving, manageJabatanOpen, setManageJabatanOpen, handleJabatanChanged, handleSubmit, onCancel } = ctrl;

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col gap-4"
    >
      <div className={`min-h-0 flex-1 space-y-8 overflow-auto pr-1 ${scroll}`}>
        <div className="flex gap-10">
        <PhotoSection ctrl={ctrl} />
        <IdentitySection ctrl={ctrl} />
        </div>

        <PersonalSection ctrl={ctrl} />

        <AddressSection ctrl={ctrl} />

        <DocumentsSection ctrl={ctrl} />

        <AccountSection ctrl={ctrl} />
      </div>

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
          {isEdit ? "Simpan Perubahan" : "Tambah Pegawai"}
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
