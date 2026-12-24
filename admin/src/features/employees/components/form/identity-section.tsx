"use client";

import { JabatanField } from "@/features/jabatan/components/jabatan-field";
import { inputClass, labelClass } from "@/features/employees/utils/employee-form-state";
import type { EmployeeFormController } from "@/features/employees/hooks/use-employee-form";

export function IdentitySection({ ctrl }: { ctrl: EmployeeFormController }) {
  const { isEdit, form, saving, jabatanOptions, setManageJabatanOpen, set } = ctrl;

  return (
    <>
          <div className="flex-col gap-4 w-full">
            <section>
              <div className="flex gap-8.5 items-center py-2">
                <div className="w-[280px]">
                  <label className={labelClass}>
                    ID Pegawai*
                    <input
                      required
                      minLength={2}
                      maxLength={60}
                      pattern="[A-Za-z0-9._\-]+"
                      title="Huruf, angka, titik, garis bawah, atau tanda hubung"
                      value={form.employeeCode}
                      onChange={(e) =>
                        set("employeeCode", e.target.value.toUpperCase())
                      }
                      placeholder="Contoh: EMP-0010"
                      className={inputClass}
                    />
                  </label>
                </div>

                <div className="w-[280px]"></div>
              </div>
              <div className="flex gap-8.5 py-2">
                <div className="w-[280px]">
                  <JabatanField
                    required={!isEdit}
                    value={form.jabatan}
                    options={jabatanOptions}
                    onChange={(jabatan) => set("jabatan", jabatan)}
                    onClear={isEdit ? () => set("jabatan", null) : undefined}
                    onManage={() => setManageJabatanOpen(true)}
                    disabled={saving}
                  />
                </div>
              </div>
              <div className="flex gap-2.5 ">
                <div className="w-[280px]">
                  <label className={labelClass}>
                    Tanggal masuk
                    <input
                      type="date"
                      value={form.tanggalMasuk}
                      onChange={(e) => set("tanggalMasuk", e.target.value)}
                      className={inputClass}
                    />
                  </label>
                </div>
                <div className="w-[280px]">
                     {isEdit && (
            <label className={labelClass}>
              Tanggal resign
              <input
                type="date"
                min={form.tanggalMasuk || undefined}
                value={form.tanggalResign}
                onChange={(e) => set("tanggalResign", e.target.value)}
                className={inputClass}
              />
            </label>
          )}
          <p className="self-end pb-2 text-[11px] text-slate-400">
            {isEdit
              ? "Lama kerja dihitung otomatis dari tanggal masuk hingga tanggal resign atau hari ini."
              : "Lama kerja dihitung otomatis dari tanggal masuk hingga hari ini."}
          </p>
                </div>
              </div>
            </section>
          </div>
    </>
  );
}
