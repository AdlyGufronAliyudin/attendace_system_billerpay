"use client";

import { inputClass, labelClass, wilayahFields } from "@/features/employees/utils/employee-form-state";
import { Section } from "@/features/employees/components/form/form-section";
import type { EmployeeFormController } from "@/features/employees/hooks/use-employee-form";

export function AddressSection({ ctrl }: { ctrl: EmployeeFormController }) {
  const { form, wilayah, sameAsKtp, setSameAsKtp, set, digits, onDirty } = ctrl;

  return (
    <>
        <Section title="Alamat KTP">
          {wilayahFields.map(({ level, label, parent }) => (
            <label key={level} className={labelClass}>
              {label}
              <select
                value={wilayah.codes[level]}
                onChange={(e) => {
                  onDirty();
                  wilayah.select(level, e.target.value);
                }}
                disabled={Boolean(parent) && !wilayah.codes[parent!]}
                className={inputClass}
              >
                <option value="">{`Pilih ${label.toLowerCase()}`}</option>
                {wilayah.options[level].map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label className={`${labelClass} sm:col-span-2 lg:col-span-3`}>
            Alamat
            <input
              maxLength={255}
              value={form.alamat}
              onChange={(e) => set("alamat", e.target.value)}
              placeholder="Nama jalan, nomor rumah, dll"
              className={inputClass}
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className={labelClass}>
              RT
              <input
                inputMode="numeric"
                value={form.rt}
                onChange={(e) => set("rt", digits(e.target.value, 3))}
                placeholder="001"
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              RW
              <input
                inputMode="numeric"
                value={form.rw}
                onChange={(e) => set("rw", digits(e.target.value, 3))}
                placeholder="001"
                className={inputClass}
              />
            </label>
          </div>
          {wilayah.error && (
            <p className="text-xs text-red-600 sm:col-span-2 lg:col-span-3">
              Data wilayah gagal dimuat. Periksa koneksi internet lalu muat
              ulang halaman.
            </p>
          )}
        </Section>

          <div className="space-y-4">
  <div className="flex items-center gap-5 border-b border-slate-100 pb-2">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
      Alamat tempat tinggal
    </p>
    <label className="flex cursor-pointer items-center gap-1.5 text-xs font-light text-black">
      (
      <input
        type="checkbox"
        checked={sameAsKtp}
        onChange={(e) => {
          onDirty();
          setSameAsKtp(e.target.checked);
        }}
        className="h-3 w-3"
      />
      <span>Sesuai dengan alamat KTP</span>
      )
    </label>
  </div>

  {/* Form di bawah ini akan otomatis menghilang jika sameAsKtp bernilai true */}
  {!sameAsKtp && (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {wilayahFields.map(({ level, label, parent }) => (
        <label key={level} className={labelClass}>
          {label}
          <select
            value={wilayah.codes[level]}
            onChange={(e) => {
              onDirty();
              wilayah.select(level, e.target.value);
            }}
            disabled={Boolean(parent) && !wilayah.codes[parent!]}
            className={inputClass}
          >
            <option value="">{`Pilih ${label.toLowerCase()}`}</option>
            {wilayah.options[level].map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </label>
      ))}
      <label className={`${labelClass} sm:col-span-2 lg:col-span-3`}>
        Alamat
        <input
          maxLength={255}
          value={form.alamat}
          onChange={(e) => set("alamat", e.target.value)}
          placeholder="Nama jalan, nomor rumah, dll"
          className={inputClass}
        />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className={labelClass}>
          RT
          <input
            inputMode="numeric"
            value={form.rt}
            onChange={(e) => set("rt", digits(e.target.value, 3))}
            placeholder="001"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          RW
          <input
            inputMode="numeric"
            value={form.rw}
            onChange={(e) => set("rw", digits(e.target.value, 3))}
            placeholder="001"
            className={inputClass}
          />
        </label>
      </div>
      {wilayah.error && (
        <p className="text-xs text-red-600 sm:col-span-2 lg:col-span-3">
          Data wilayah gagal dimuat. Periksa koneksi internet lalu muat
          ulang halaman.
        </p>
      )}
    </div>
  )}
</div>


    </>
  );
}
