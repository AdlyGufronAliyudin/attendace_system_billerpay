"use client";

import { Camera, Trash2 } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { EmployeeAvatar } from "@/features/employees/components/employee-avatar";
import type { EmployeeFormController } from "@/features/employees/hooks/use-employee-form";

export function PhotoSection({ ctrl }: { ctrl: EmployeeFormController }) {
  const { form, saving, photo, removePhoto, photoInput, choosePhoto, clearPhoto, employee } = ctrl;

  return (
    <>
          <div className="">
            <div className="flex-col gap-8.5">
              <EmployeeAvatar
                userId={employee?.id}
                photoKey={removePhoto ? null : employee?.photoKey}
                previewUrl={photo?.url}
                name={form.nama || "pegawai"}
                className="aspect-[3/4] w-[140px] rounded-lg border border-slate-200"
              />
              <div className="py-2">
                <input
                  ref={photoInput}
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => {
                    choosePhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => photoInput.current?.click()}
                    disabled={saving}
                    className="w-[140px]"
                  >
                    <Camera size={15} />
                    Pilih foto
                  </Button>
                  {(photo || (employee?.photoKey && !removePhoto)) && (
                    <Button
                      type="button"
                      variant="danger"
                      onClick={clearPhoto}
                      disabled={saving}
                      className="w-[140px] bg-red-500"
                    >
                      <Trash2 size={15} />
                      Hapus foto
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>

    </>
  );
}
