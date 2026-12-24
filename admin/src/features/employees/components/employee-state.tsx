"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { LoadingSpinner } from "@/shared/components/ui/loading-spinner";

export function EmployeeState({ loading, error }: { loading: boolean; error: string | null }) {
  const router = useRouter();

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner /></div>;
  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
      <p className="text-base font-semibold text-slate-800">Pegawai tidak ditemukan</p>
      <p className="text-sm text-slate-500">{error ?? "Tautan tidak valid."}</p>
      <Button variant="secondary" onClick={() => router.push("/employees")}><ArrowLeft size={15} />Kembali ke Data Pegawai</Button>
    </section>
  );
}
