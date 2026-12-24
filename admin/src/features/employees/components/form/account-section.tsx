"use client";

import { Eye, EyeOff } from "lucide-react";
import type { EmployeeRole } from "@/features/employees/types";
import { inputClass, labelClass } from "@/features/employees/utils/employee-form-state";
import { Section } from "@/features/employees/components/form/form-section";
import type { EmployeeFormController } from "@/features/employees/hooks/use-employee-form";

export function AccountSection({ ctrl }: { ctrl: EmployeeFormController }) {
  const { isEdit, me, form, showPassword, setShowPassword, set } = ctrl;

  return (
    <>
        <Section title="Akun login">
          <label className={labelClass}>
            Username*
            <input
              required
              minLength={3}
              maxLength={50}
              value={form.username}
              onChange={(e) => set("username", e.target.value)}
              placeholder="Masukkan username"
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            {isEdit ? "Password baru" : "Password"}{" "}
            <span className="font-normal text-slate-400">(opsional)</span>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                placeholder={
                  isEdit
                    ? "Kosongkan jika tidak diubah"
                    : "Kosongkan untuk generate otomatis"
                }
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <span className="block text-[11px] font-normal text-slate-400">
              {isEdit
                ? "Minimal 8 karakter. Jika diisi, pegawai harus login ulang."
                : "Minimal 8 karakter. Jika kosong, sistem membuat password sementara."}
            </span>
          </label>
          <label className={labelClass}>
            Role akun
            <select
              value={form.role}
              onChange={(e) => set("role", e.target.value as EmployeeRole)}
              className={inputClass}
            >
              <option value="PEGAWAI">Pegawai</option>
              <option value="ADMIN">Admin</option>
              {(me?.role === "SUPERVISOR" || form.role === "SUPERVISOR") && (
                <option value="SUPERVISOR" disabled={me?.role !== "SUPERVISOR"}>
                  Supervisor
                </option>
              )}
            </select>
          </label>
        </Section>
    </>
  );
}
