"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  LoaderCircle,
} from "lucide-react";
import { login, logout } from "@/shared/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [reason, setReason] = useState<string | null>(null);
  useEffect(() => {
    setReason(new URLSearchParams(window.location.search).get("reason"));
  }, []);
  const sessionReplaced = reason === "session-replaced";
  const forbidden = reason === "forbidden";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({
    username: "",
    password: "",
    general: "",
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const nextErrors = { username: "", password: "", general: "" };
    if (!username.trim()) nextErrors.username = "Username wajib diisi.";
    if (!password) nextErrors.password = "Password wajib diisi.";
    setErrors(nextErrors);
    if (nextErrors.username || nextErrors.password) return;

    setLoading(true);
    try {
      const user = await login(username.trim(), password);
      if (user.role === "PEGAWAI") {
        await logout();
        setErrors((current) => ({
          ...current,
          general:
            "Akun Pegawai tidak memiliki akses ke panel admin. Gunakan akun Admin atau Supervisor.",
        }));
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setErrors((current) => ({
        ...current,
        general:
          error instanceof Error
            ? error.message
            : "Login gagal. Silakan coba kembali.",
      }));
    } finally {
      setLoading(false);
    }
  }

  const inputClass = (invalid: boolean) =>
    `!h-12 !min-h-12 w-full rounded-lg border bg-white pl-11 pr-4 !text-sm text-slate-800 outline-none transition placeholder:text-slate-500 disabled:cursor-not-allowed disabled:bg-slate-100 ${
      invalid
        ? "border-red-500 ring-2 ring-red-100"
        : "border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
    }`;

  return (
    <main className="flex h-dvh items-center justify-center overflow-y-auto bg-white px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            draggable={false}
            src="/logo/logo.webp"
            alt="Billerpay Logo"
            width={180}
            height={80}
            priority
            className="mb-4 h-auto w-44 object-contain"
          />
          <h1 className="text-xl font-bold tracking-tight text-slate-800">
            sistem manajemen absensi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            login untuk mengakses akun
          </p>
        </div>

        <section className="rounded-2xl border border-slate-100 bg-slate-50 p-6 shadow-sm sm:p-8">
          {forbidden && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
            >
              Akun Pegawai tidak memiliki akses ke panel admin. Gunakan akun
              Admin atau Supervisor.
            </div>
          )}
          {sessionReplaced && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
            >
              Sesi ini telah digantikan oleh login di perangkat atau tab lain.
              Silakan login kembali.
            </div>
          )}
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="username"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Username
              </label>
              <div className="relative">
                <UserRound
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Masukkan username"
                  value={username}
                  disabled={loading}
                  aria-invalid={!!errors.username}
                  aria-describedby={
                    errors.username ? "username-error" : undefined
                  }
                  onChange={(event) => {
                    setUsername(event.target.value);
                    setErrors((current) => ({
                      ...current,
                      username: "",
                      general: "",
                    }));
                  }}
                  style={{ height: "48px" }}
                  className={inputClass(!!errors.username)}
                />
              </div>
              {errors.username && (
                <p id="username-error" className="mt-1.5 text-xs text-red-600">
                  {errors.username}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={password}
                  disabled={loading}
                  aria-invalid={!!errors.password}
                  aria-describedby={
                    errors.password ? "password-error" : undefined
                  }
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setErrors((current) => ({
                      ...current,
                      password: "",
                      general: "",
                    }));
                  }}
                  style={{ height: "48px" }}
                  className={`${inputClass(!!errors.password)} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  disabled={loading}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-600 disabled:opacity-50"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="mt-1.5 text-xs text-red-600">
                  {errors.password}
                </p>
              )}
            </div>
            {errors.general && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {errors.general}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              style={{ height: "48px" }}
              className="flex !h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Memproses login...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>
        </section>
        <p className="mt-8 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} Billerpay. All rights reserved.
        </p>
      </div>
    </main>
  );
}
