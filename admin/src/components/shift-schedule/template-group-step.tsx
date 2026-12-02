"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ChevronDown, Plus, Search, Shuffle, Trash2, UserPlus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EmployeeLite } from "@/components/schedules/types";
import { newGroupDraft, scheduleSummary } from "./template-form";
import type { GroupDraft } from "./template-form";
import { MAX_GROUPS, formatWorkMinutes } from "./types";
import type { TemplatePattern } from "./types";

const fieldClass = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60";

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
  const [activeKey, setActiveKey] = useState<string | null>(groups[0]?.key ?? null);
  const [pickerKey, setPickerKey] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const byId = useMemo(() => new Map((employees ?? []).map((employee) => [employee.id, employee])), [employees]);
  const assigned = useMemo(() => new Set(groups.flatMap((group) => group.memberIds)), [groups]);
  const pool = useMemo(() => (employees ?? []).filter((employee) => !assigned.has(employee.id)), [employees, assigned]);
  const query = search.trim().toLowerCase();
  const visiblePool = query ? pool.filter((employee) => employee.nama.toLowerCase().includes(query) || employee.employeeCode.toLowerCase().includes(query)) : pool;
  const openKey = groups.some((group) => group.key === activeKey) ? activeKey : null;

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
    const remaining = groups.filter((group) => group.key !== key);
    onChange(remaining);
    if (activeKey === key) setActiveKey(remaining[0].key);
    if (pickerKey === key) setPickerKey(null);
  }

  if (loading) return <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">Memuat daftar pegawai jabatan ini...</p>;
  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  if (employees && employees.length === 0) return <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Belum ada pegawai aktif pada jabatan ini. Tambahkan pegawai ke jabatan tersebut terlebih dahulu, atau pilih jabatan lain.</p>;

  return (
    <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-5 lg:grid-rows-[minmax(0,1fr)]">
      <div className="space-y-3 lg:col-span-2 lg:min-h-0 lg:overflow-y-auto lg:pr-1 [scrollbar-width:thin]">
        {notice && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{notice}</p>}

        <section className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3" aria-label="Pegawai belum masuk grup">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-700"><span className={pool.length > 0 ? "text-amber-700" : "text-slate-800"}>{pool.length}</span> anggota belum punya grup</p>
            <div className="flex gap-1.5">
              <Button type="button" size="sm" variant="secondary" disabled={disabled || pool.length === 0} onClick={distribute}><Shuffle size={13} />Bagi rata</Button>
              <Button type="button" size="sm" variant="secondary" disabled={disabled || groups.length >= MAX_GROUPS} onClick={addGroup}><Plus size={13} />Tambah grup</Button>
            </div>
          </div>
          {pool.length > 0
            ? <ul className="flex max-h-20 flex-wrap gap-1 overflow-y-auto [scrollbar-width:thin]">{pool.map((employee) => <li key={employee.id} className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600">{employee.nama}</li>)}</ul>
            : <p className="text-[11px] text-slate-500">Semua pegawai sudah masuk grup.</p>}
        </section>

        {groups.map((group, index) => {
          const isActive = openKey === group.key;
          const picking = pickerKey === group.key;
          return (
            <section key={group.key} aria-label={`Grup ${group.name}`} className={`space-y-2 rounded-xl border bg-white p-3 transition ${isActive ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-200"}`}>
              <div className="flex items-center gap-2">
                <input value={group.name} maxLength={60} disabled={disabled} onFocus={() => setActiveKey(group.key)} onChange={(event) => patchGroup(group.key, { name: event.target.value })} placeholder={`Nama grup ${index + 1}`} aria-label={`Nama grup ${index + 1}`} className={fieldClass} />
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600"><Users size={12} />{group.memberIds.length}</span>
                <button type="button" onClick={() => removeGroup(group.key)} disabled={disabled || groups.length <= 2} aria-label={`Hapus ${group.name}`} title={groups.length <= 2 ? "Minimal 2 grup" : "Hapus grup"} className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"><Trash2 size={15} /></button>
              </div>

              {group.memberIds.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {group.memberIds.map((id) => (
                    <li key={id} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 py-0.5 pl-2.5 pr-1 text-xs text-slate-700">
                      {byId.get(id)?.nama ?? `Pegawai #${id}`}
                      <button type="button" disabled={disabled} onClick={() => patchGroup(group.key, { memberIds: group.memberIds.filter((item) => item !== id) })} aria-label={`Keluarkan ${byId.get(id)?.nama ?? id} dari ${group.name}`} className="rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"><X size={12} /></button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" variant={picking ? "primary" : "secondary"} disabled={disabled || pool.length === 0} onClick={() => openPicker(group.key)}><UserPlus size={13} />Tambah anggota</Button>
                {!isActive && <button type="button" onClick={() => setActiveKey(group.key)} className="text-xs font-medium text-blue-700 hover:underline">Atur shift grup ini</button>}
                {isActive && <span className="text-[11px] font-medium text-blue-700">Jadwal grup dibuka di panel kanan →</span>}
              </div>

              {picking && (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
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
            </section>
          );
        })}
      </div>

      <div className="min-w-0 space-y-2 lg:col-span-3 lg:min-h-0 lg:overflow-y-auto lg:pr-1 [scrollbar-width:thin]">
        <p className="text-xs text-slate-500"><b className="text-slate-700">Jadwal shift semua grup</b> · klik grup untuk membuka dan mengatur jadwalnya.</p>
        {groups.map((group, index) => {
          const open = openKey === group.key;
          const summary = scheduleSummary(pattern, group.days, group.dates, range);
          const name = group.name.trim() || `Grup ${index + 1}`;
          const weekly = pattern === "WEEKLY";
          return (
            <section key={group.key} aria-label={`Jadwal ${name}`} className={`rounded-xl border bg-white transition ${open ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-200"}`}>
              <button type="button" aria-expanded={open} onClick={() => setActiveKey(open ? null : group.key)} className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="truncate text-sm font-semibold text-slate-800">{name}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500"><Users size={11} />{group.memberIds.length} pegawai</span>
                  </span>
                  {summary.workDays === 0
                    ? <span className="block text-[11px] text-amber-700">Belum ada jadwal kerja.</span>
                    : <>
                      <span className="block text-[11px] text-slate-600">{summary.workDays} {weekly ? "hari kerja/minggu" : "tanggal kerja"} · total jam kerja <b className="text-slate-800">{formatWorkMinutes(summary.minutes)}{weekly ? "/minggu" : ""}</b></span>
                      <span className="flex flex-wrap gap-1">
                        {summary.shifts.map((shift) => <span key={shift.key} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"><span className="size-2.5 rounded-full" style={{ backgroundColor: shift.color }} />{shift.name.trim() || "Shift"} <span className="tabular-nums text-slate-400">{shift.startTime}–{shift.endTime}</span></span>)}
                      </span>
                    </>}
                </span>
                <ChevronDown size={16} className={`mt-0.5 shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
              </button>
              {open && <div className="border-t border-slate-100 p-3">{renderSchedule(group)}</div>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
