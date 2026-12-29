"use client";

import {
  inputClass,
  labelClass,
  wilayahFields,
} from "@/features/employees/utils/employee-form-state";
import { Section } from "@/features/employees/components/form/form-section";
import type { EmployeeFormController } from "@/features/employees/hooks/use-employee-form";
import type { useWilayah } from "@/features/employees/hooks/use-wilayah";

type AddressFieldsProps = {
  wilayah: ReturnType<typeof useWilayah>;
  alamat: string;
  rt: string;
  rw: string;
  onAlamat: (value: string) => void;
  onRt: (value: string) => void;
  onRw: (value: string) => void;
  onDirty: () => void;
};

function AddressFields({
  wilayah,
  alamat,
  rt,
  rw,
  onAlamat,
  onRt,
  onRw,
  onDirty,
}: AddressFieldsProps) {
  return (
    <>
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
      {wilayah.unmatched && (
        <p className="text-xs text-slate-500 sm:col-span-2 lg:col-span-4">
          Wilayah tersimpan: {wilayah.unmatched}. Pilih ulang bila ingin
          mengubahnya.
        </p>
      )}
      <label className={`${labelClass} sm:col-span-2 lg:col-span-3`}>
        Alamat
        <input
          maxLength={255}
          value={alamat}
          onChange={(e) => onAlamat(e.target.value)}
          placeholder="Nama jalan, nomor rumah, dll"
          className={inputClass}
        />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className={labelClass}>
          RT
          <input
            inputMode="numeric"
            value={rt}
            onChange={(e) => onRt(e.target.value)}
            placeholder="001"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          RW
          <input
            inputMode="numeric"
            value={rw}
            onChange={(e) => onRw(e.target.value)}
            placeholder="001"
            className={inputClass}
          />
        </label>
      </div>
      {wilayah.error && (
        <p className="text-xs text-red-600 sm:col-span-2 lg:col-span-4">
          Data wilayah gagal dimuat. Periksa koneksi internet lalu muat ulang
          halaman.
        </p>
      )}
    </>
  );
}

export function AddressSection({ ctrl }: { ctrl: EmployeeFormController }) {
  const { form, wilayah, wilayahDomisili, set, digits, onDirty } = ctrl;

  return (
    <>
      <Section title="Alamat KTP">
        <AddressFields
          wilayah={wilayah}
          alamat={form.alamat}
          rt={form.rt}
          rw={form.rw}
          onAlamat={(value) => set("alamat", value)}
          onRt={(value) => set("rt", digits(value, 3))}
          onRw={(value) => set("rw", digits(value, 3))}
          onDirty={onDirty}
        />
      </Section>

      <div className="space-y-4">
        <div className="flex gap-2 border-b border-slate-100 pb-2 text-xs">
          <p className="font-semibold uppercase tracking-wide text-slate-500">
            Alamat tempat tinggal
          </p>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-light text-black">
            (
            <input
              type="checkbox"
              checked={form.domisiliSamaKtp}
              onChange={(e) => set("domisiliSamaKtp", e.target.checked)}
              className="h-3 w-3 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Sesuai dengan alamat KTP )
          </label>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {!form.domisiliSamaKtp && (
            <AddressFields
              wilayah={wilayahDomisili}
              alamat={form.domisiliAlamat}
              rt={form.domisiliRt}
              rw={form.domisiliRw}
              onAlamat={(value) => set("domisiliAlamat", value)}
              onRt={(value) => set("domisiliRt", digits(value, 3))}
              onRw={(value) => set("domisiliRw", digits(value, 3))}
              onDirty={onDirty}
            />
          )}
        </div>
      </div>
    </>
  );
}
