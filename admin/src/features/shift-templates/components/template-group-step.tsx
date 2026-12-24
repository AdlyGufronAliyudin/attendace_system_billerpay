"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { CheckCircle2, ChevronRight, CircleAlert, MousePointerClick, Plus, Search, Shuffle, Trash2, UserPlus, UserX, Users, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import type { EmployeeLite } from "@/features/schedules/types";
import { newGroupDraft, scheduleProblem, scheduleSummary } from "@/features/shift-templates/utils/template-form";
import type { GroupDraft } from "@/features/shift-templates/utils/template-form";
import { MAX_GROUPS, formatWorkMinutes } from "@/features/shift-templates/types";
import type { TemplatePattern } from "@/features/shift-templates/types";

const fieldClass = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60";

/**
 * Langkah "Grup & penugasan" (tipe jadwal Rotasi Grup).
 *
 * Susunan layar:
 *  1. Bilah status di paling atas: berapa pegawai yang belum punya grup + aksi "Bagi rata" dan "Tambah grup".
 *     Sengaja bukan kartu grup supaya tidak tertukar dengan grup.
 *  2. Kiri  : daftar kotak grup (nama, tombol tambah anggota, anggota, status shift).
 *  3. Kanan : form penugasan shift. Baru muncul setelah sebuah kotak grup diklik (pola master-detail).
 */
export function GroupStep({
  groups,
  pattern,
  range,
  employees,
  loading,
  error,
  notice,
  onChange,
  disabled,
  renderSchedule,
}: {
  groups: GroupDraft[];
  pattern: TemplatePattern;
  range: { start: string; end: string };
  employees: EmployeeLite[] | null;
  loading: boolean;
  error: string;
  notice: string;
  onChange: (next: GroupDraft[]) => void;
  disabled?: boolean;
  renderSchedule: (group: GroupDraft) => ReactNode;
}) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [pickerKey, setPickerKey] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const detailRef = useRef<HTMLDivElement>(null);
  const scrollOnSelect = useRef(false);

  const byId = useMemo(() => new Map((employees ?? []).map((employee) => [employee.id, employee])), [employees]);
  const assigned = useMemo(() => new Set(groups.flatMap((group) => group.memberIds)), [groups]);
  const pool = useMemo(() => (employees ?? []).filter((employee) => !assigned.has(employee.id)), [employees, assigned]);
  const query = search.trim().toLowerCase();
  const visiblePool = query ? pool.filter((employee) => employee.nama.toLowerCase().includes(query) || employee.employeeCode.toLowerCase().includes(query)) : pool;
  const openKey = groups.some((group) => group.key === activeKey) ? activeKey : null;
  const weekly = pattern === "WEEKLY";

  const rows = groups.map((group, index) => {
    const summary = scheduleSummary(pattern, group.days, group.dates, range);
    const problem = summary.workDays === 0 ? null : scheduleProblem(pattern, group.days, group.dates, range);
    return { group, index, summary, problem, name: group.name.trim() || `Grup ${index + 1}`, ready: summary.workDays > 0 && !problem };
  });
  const openRow = rows.find((row) => row.group.key === openKey) ?? null;

  // Di layar sempit form shift tampil di bawah daftar grup, jadi gulir ke sana saat kotak grup diklik.
  useEffect(() => {
    const shouldScroll = scrollOnSelect.current;
    scrollOnSelect.current = false;
    if (!shouldScroll || !openKey || !detailRef.current) return;
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    detailRef.current.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, [openKey]);

  function patchGroup(key: string, patch: Partial<GroupDraft>) {
    onChange(groups.map((group) => (group.key === key ? { ...group, ...patch } : group)));
  }

  function openPicker(key: string) {
    setPickerKey(pickerKey === key ? null : key);
    setActiveKey(key);
    setSearch("");
    setSelected(new Set());
  }

  function toggle(id: number) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function confirmAdd(group: GroupDraft) {
    if (selected.size === 0) return;
    patchGroup(group.key, { memberIds: [...group.memberIds, ...selected] });
    setSelected(new Set());
    setPickerKey(null);
  }

  function distribute() {
    if (pool.length === 0 || groups.length === 0) return;
    const next = groups.map((group) => ({ ...group, memberIds: [...group.memberIds] }));
    for (const employee of [...pool].sort((a, b) => a.nama.localeCompare(b.nama))) {
      const target = next.reduce((best, group) => (group.memberIds.length < best.memberIds.length ? group : best), next[0]);
      target.memberIds.push(employee.id);
    }
    onChange(next);
  }

  function addGroup() {
    if (groups.length >= MAX_GROUPS) return;
    const created = newGroupDraft(groups.length);
    onChange([...groups, created]);
    setActiveKey(created.key);
  }

  function removeGroup(key: string) {
    if (groups.length <= 2) return;
    onChange(groups.filter((group) => group.key !== key));
    if (activeKey === key) setActiveKey(null);
    if (pickerKey === key) setPickerKey(null);
  }

  if (loading) return <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">Memuat daftar pegawai jabatan ini...</p>;
  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  if (employees && employees.length === 0) return <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Belum ada pegawai aktif pada jabatan ini. Tambahkan pegawai ke jabatan tersebut terlebih dahulu, atau pilih jabatan lain.</p>;

  return (
    <div className="flex flex-col gap-3 lg:min-h-0 lg:flex-1">
      {notice && <p role="status" className="shrink-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{notice}</p>}

      {/* 1. Bilah status & aksi: terpisah dari kotak grup */}
      <div role="region" aria-label="Pegawai yang belum masuk grup" className={`shrink-0 rounded-xl border px-3 py-2.5 ${pool.length > 0 ? "border-amber-200 bg-amber-50/70" : "border-emerald-200 bg-emerald-50/70"}`}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="flex min-w-0 items-center gap-2 text-sm text-slate-700">
            {pool.length > 0 ? <UserX size={16} className="shrink-0 text-amber-600" aria-hidden="true" /> : <CheckCircle2 size={16} className="shrink-0 text-emerald-600" aria-hidden="true" />}
            <span><b className={pool.length > 0 ? "text-amber-700" : "text-emerald-700"}>{pool.length}</b> anggota belum punya grup{pool.length === 0 && <span className="text-slate-500"> · semua pegawai sudah masuk grup</span>}</span>
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] text-slate-500">{groups.length}/{MAX_GROUPS} grup</span>
            <Button type="button" size="sm" variant="secondary" disabled={disabled || pool.length === 0} onClick={distribute} title="Bagikan pegawai yang belum punya grup secara merata ke semua grup"><Shuffle size={13} />Bagi rata</Button>
            <Button type="button" size="sm" variant="secondary" disabled={disabled || groups.length >= MAX_GROUPS} onClick={addGroup} title={groups.length >= MAX_GROUPS ? `Maksimal ${MAX_GROUPS} grup` : "Tambah grup baru"}><Plus size={13} />Tambah grup</Button>
          </div>
        </div>
        {pool.length > 0 && (
          <ul className="mt-2 flex max-h-16 flex-wrap gap-1 overflow-y-auto [scrollbar-width:thin]">
            {pool.map((employee) => <li key={employee.id} className="rounded-full border border-amber-200 bg-white px-2 py-0.5 text-[11px] text-slate-600">{employee.nama}</li>)}
          </ul>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-5 lg:grid-rows-[minmax(0,1fr)]">
        {/* 2. Daftar kotak grup */}
        <div className="space-y-2.5 lg:col-span-2 lg:min-h-0 lg:overflow-y-auto lg:pr-1 [scrollbar-width:thin]">
          {rows.map(({ group, index, summary, problem, name }) => {
            const isActive = openKey === group.key;
            const picking = pickerKey === group.key;
            return (
              <section
                key={group.key}
                aria-label={`Grup ${name}`}
                aria-current={isActive ? "true" : undefined}
                onClick={(event) => {
                  if (group.key !== openKey) scrollOnSelect.current = !(event.target as HTMLElement).closest("button, input, label, textarea, select");
                  setActiveKey(group.key);
                }}
                onFocusCapture={() => {
                  if (group.key === openKey) return;
                  scrollOnSelect.current = false;
                  setActiveKey(group.key);
                }}
                className={`cursor-pointer rounded-xl border bg-white p-3 transition ${isActive ? "border-blue-500 bg-blue-50/30 ring-1 ring-blue-500" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/60"}`}
              >
                {/* Nama grup + tombol tambah anggota + hapus */}
                <div className="flex items-center gap-2">
                  <input value={group.name} maxLength={60} disabled={disabled} onChange={(event) => patchGroup(group.key, { name: event.target.value })} placeholder={`Nama grup ${index + 1}`} aria-label={`Nama grup ${index + 1}`} className={fieldClass} />
                  <Button type="button" size="sm" className="shrink-0" variant={picking ? "primary" : "secondary"} disabled={disabled || pool.length === 0} onClick={() => openPicker(group.key)} title={pool.length === 0 ? "Semua pegawai sudah masuk grup" : "Pilih pegawai yang belum punya grup"}><UserPlus size={13} />Tambah anggota</Button>
                  <button type="button" onClick={(event) => { event.stopPropagation(); removeGroup(group.key); }} disabled={disabled || groups.length <= 2} aria-label={`Hapus ${name}`} title={groups.length <= 2 ? "Minimal 2 grup" : "Hapus grup"} className="shrink-0 rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"><Trash2 size={15} /></button>
                </div>

                {/* Anggota: ikon users + jumlah, lalu daftar nama */}
                <div className="mt-2.5">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700"><Users size={13} className="text-slate-400" aria-hidden="true" />{group.memberIds.length}<span className="font-normal text-slate-500">anggota</span></p>
                  {group.memberIds.length > 0 ? (
                    <ul className="max-h-32 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white [scrollbar-width:thin]">
                      {group.memberIds.map((id) => {
                        const member = byId.get(id);
                        const memberName = member?.nama ?? `Pegawai #${id}`;
                        return (
                          <li key={id} className="flex items-center gap-2 py-1 pl-2.5 pr-1 text-xs">
                            <span className="min-w-0 flex-1 truncate text-slate-800">{memberName}</span>
                            {member && <span className="shrink-0 text-[11px] text-slate-400">{member.employeeCode}</span>}
                            <button type="button" disabled={disabled} onClick={() => patchGroup(group.key, { memberIds: group.memberIds.filter((item) => item !== id) })} aria-label={`Keluarkan ${memberName} dari ${name}`} className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={12} /></button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-500">Belum ada anggota. Klik <b className="font-medium text-slate-600">Tambah anggota</b> untuk memilih pegawai.</p>
                  )}
                </div>

                {picking && (
                  <div className="mt-2.5 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                    <div className="relative">
                      <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama / kode pegawai" aria-label="Cari pegawai" className={`${fieldClass} pl-8`} />
                    </div>
                    <ul className="max-h-40 space-y-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
                      {visiblePool.map((employee) => (
                        <li key={employee.id}>
                          <label className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm ${selected.has(employee.id) ? "border-blue-300 bg-blue-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
                            <input type="checkbox" className="size-4 accent-blue-600" checked={selected.has(employee.id)} onChange={() => toggle(employee.id)} />
                            <span className="min-w-0 flex-1 truncate text-slate-800">{employee.nama}</span>
                            <span className="shrink-0 text-[11px] text-slate-400">{employee.employeeCode}</span>
                          </label>
                        </li>
                      ))}
                      {visiblePool.length === 0 && <li className="rounded-lg bg-white px-3 py-3 text-center text-xs text-slate-500">Tidak ada pegawai yang cocok.</li>}
                    </ul>
                    <div className="flex justify-end gap-1.5">
                      <Button type="button" size="sm" variant="secondary" onClick={() => setPickerKey(null)}>Batal</Button>
                      <Button type="button" size="sm" disabled={selected.size === 0} onClick={() => confirmAdd(group)}>Tambahkan{selected.size > 0 ? ` (${selected.size})` : ""}</Button>
                    </div>
                  </div>
                )}

                {/* Status shift grup: terlihat tanpa harus membuka form */}
                <p className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2 text-[11px]">
                  {summary.workDays === 0 ? (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700"><CircleAlert size={12} aria-hidden="true" />Shift belum diatur</span>
                  ) : problem ? (
                    <span className="inline-flex min-w-0 items-center gap-1 font-medium text-amber-700"><CircleAlert size={12} className="shrink-0" aria-hidden="true" /><span className="truncate" title={problem}>{problem}</span></span>
                  ) : (
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-600">
                      <span className="flex shrink-0 gap-0.5" aria-hidden="true">{summary.shifts.slice(0, 4).map((shift) => <span key={shift.key} className="size-2.5 rounded-full" style={{ backgroundColor: shift.color }} />)}</span>
                      <span className="truncate">{summary.workDays} {weekly ? "hari kerja/minggu" : "tanggal kerja"} · {formatWorkMinutes(summary.minutes)}{weekly ? "/minggu" : ""}</span>
                    </span>
                  )}
                  <ChevronRight size={14} aria-hidden="true" className={`ml-auto shrink-0 max-lg:rotate-90 ${isActive ? "text-blue-600" : "text-slate-300"}`} />
                </p>
              </section>
            );
          })}
        </div>

        {/* 3. Form penugasan shift grup yang dipilih */}
        <div ref={detailRef} className="min-w-0 lg:col-span-3 lg:min-h-0 lg:overflow-y-auto lg:pr-1 [scrollbar-width:thin]">
          {openRow ? (
            <section aria-label={`Penugasan shift ${openRow.name}`} className="rounded-xl border border-blue-200 bg-white">
              <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-slate-100 bg-white px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">Penugasan shift</p>
                  <h4 className="truncate text-sm font-semibold text-slate-800">{openRow.name}</h4>
                  <p className="text-xs text-slate-500">{openRow.group.memberIds.length} pegawai{openRow.summary.workDays > 0 && ` · ${openRow.summary.workDays} ${weekly ? "hari kerja/minggu" : "tanggal kerja"} · ${formatWorkMinutes(openRow.summary.minutes)}${weekly ? "/minggu" : ""}`}</p>
                </div>
                <Button type="button" size="sm" variant="ghost" onClick={() => setActiveKey(null)}><X size={14} />Tutup</Button>
              </header>
              <div className="p-4">{renderSchedule(openRow.group)}</div>
            </section>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-8 text-center lg:h-full">
              <MousePointerClick size={30} className="text-slate-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-700">Pilih grup untuk mengatur shift</p>
              <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">Klik salah satu kotak grup di daftar grup. Form penugasan shift grup itu akan muncul di sini.</p>
              <ul className="mt-5 w-full max-w-sm space-y-1.5 text-left" aria-label="Status shift tiap grup">
                {rows.map(({ group, summary, name, ready }) => (
                  <li key={group.key}>
                    <button type="button" onClick={() => setActiveKey(group.key)} className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs transition hover:border-blue-300 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                      {ready ? <CheckCircle2 size={14} className="shrink-0 text-emerald-600" aria-hidden="true" /> : <CircleAlert size={14} className="shrink-0 text-amber-600" aria-hidden="true" />}
                      <span className="min-w-0 flex-1 truncate font-medium text-slate-700">{name}</span>
                      <span className={ready ? "text-emerald-700" : "text-amber-700"}>{ready ? `${summary.workDays} ${weekly ? "hari kerja" : "tanggal kerja"}` : "Belum lengkap"}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
