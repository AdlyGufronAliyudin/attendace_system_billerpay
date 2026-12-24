"use client";

import { RequiredMark } from "@/shared/components/ui/required-mark";
import { pendidikanOptions } from "@/features/employees/utils/utils";
import { inputClass, labelClass } from "@/features/employees/utils/employee-form-state";
import { Section } from "@/features/employees/components/form/form-section";
import type { EmployeeFormController } from "@/features/employees/hooks/use-employee-form";

export function PersonalSection({ ctrl }: { ctrl: EmployeeFormController }) {
  const { form, set, digits } = ctrl;

  return (
    <>
        <Section title="Data pribadi">
          <label className={labelClass}>
            NIK<RequiredMark />
            <input
              required
              inputMode="numeric"
              pattern="\d{16}"
              title="NIK terdiri dari 16 digit angka"
              value={form.nik}
              onChange={(e) => set("nik", digits(e.target.value, 16))}
              placeholder="16 digit NIK"
              className={`${inputClass} tabular-nums`}
            />
          </label>
          <label className={labelClass}>
            Nama lengkap<RequiredMark />
            <input
              required
              minLength={2}
              maxLength={60}
              value={form.nama}
              onChange={(e) => set("nama", e.target.value)}
              placeholder="Masukkan nama lengkap"
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            No HP
            <input
              type="tel"
              inputMode="tel"
              maxLength={16}
              value={form.noHp}
              onChange={(e) =>
                set("noHp", e.target.value.replace(/[^\d+]/g, ""))
              }
              placeholder="08xxxxxxxxxx"
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Pendidikan terakhir
            <select
              value={form.pendidikan}
              onChange={(e) => set("pendidikan", e.target.value)}
              className={inputClass}
            >
              <option value="">Pilih pendidikan</option>
              {pendidikanOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </Section>
    </>
  );
}
