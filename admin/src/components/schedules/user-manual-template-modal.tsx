"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eraser } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { addDays, eachISODate, parseISODate, toISODate, todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cloneDrafts, contrastText, draftError, draftToInput, newShiftDraft } from "@/components/shift-schedule/types";
import type { ShiftDraft } from "@/components/shift-schedule/types";
import { ShiftInlineEditor } from "@/components/shift-schedule/shift-inline-editor";
import { useToast } from "@/providers/toast-provider";
import { datesOfMonth, monthGrid, monthLabel } from "./month-grid";
import type { EmployeeLite } from "./types";

export type ManualPattern = "WEEKLY" | "MONTHLY" | "YEARLY";

type Slot = { isDayOff: boolean; shift: ShiftDraft | null };
type Brush = "SHIFT" | "OFF" | "ERASE";

const MAX_SLOTS = 366;
const WEEKDAY_LONG = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const WEEKDAY_HEAD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const PATTERNS: { value: ManualPattern; label: string; hint: string }[] = [
  { value: "WEEKLY", label: "Mingguan", hint: "Satu pola 7 hari yang diulang setiap minggu pada rentang tanggal." },
  { value: "MONTHLY", label: "Bulanan", hint: "Atur jadwal tanggal demi tanggal untuk satu bulan." },
  { value: "YEARLY", label: "Tahunan", hint: "Atur jadwal tanggal demi tanggal untuk satu tahun, bulan demi bulan." },
];

function dayCount(start: string, end: string) {
  if (!start || !end) return 0;
  return Math.round((new Date(`${end}T00:00:00Z`).getTime() - new Date(`${start}T00:00:00Z`).getTime()) / 86_400_000) + 1;
}

function SlotChips({ slot }: { slot: Slot }) {
  if (slot.isDayOff || !slot.shift) return <span className="rounded bg-slate-200 px-1 text-[9px] font-bold leading-4 text-slate-600">Libur</span>;
  return (
    <span className="w-full truncate rounded px-1 text-[9px] font-bold leading-4" style={{ backgroundColor: slot.shift.color, color: contrastText(slot.shift.color) }} title={`${slot.shift.name} ${slot.shift.startTime}-${slot.shift.endTime}`}>{slot.shift.name}</span>
  );
}

function DatePainter({ month, map, onPaint, canPaint }: { month: string; map: Record<string, Slot>; onPaint: (date: string) => void; canPaint: boolean }) {
  const grid = useMemo(() => monthGrid(month), [month]);
  return (
    <div className="grid grid-cols-7 gap-1 text-center">
      {WEEKDAY_HEAD.map((label, index) => <span key={label} className={`pb-1 text-[10px] font-semibold uppercase tracking-wide ${index >= 5 ? "text-red-400" : "text-slate-400"}`}>{label}</span>)}
      {grid.map((date) => {
        if (!date.startsWith(month)) return <span key={date} aria-hidden="true" />;
        const slot = map[date];
        return (
          <button key={date} type="button" onClick={() => onPaint(date)} disabled={!canPaint} className={`flex min-h-[3.5rem] flex-col items-center gap-0.5 rounded-lg border px-0.5 pb-1 pt-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed ${slot ? "border-blue-200 bg-blue-50/50" : "border-slate-100 hover:border-blue-300 hover:bg-blue-50/40"}`}>
            <span className="text-[11px] font-semibold tabular-nums text-slate-600">{Number(date.slice(8))}</span>
            {slot && <SlotChips slot={slot} />}
          </button>
        );
      })}
    </div>
  );
}

export function UserManualTemplateModal({
  open,
  user,
  initialPattern,
  anchorMonth,
  onClose,
  onSaved,
}: {
  open: boolean;
  user: EmployeeLite | null;
  initialPattern: ManualPattern;
  anchorMonth: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [pattern, setPattern] = useState<ManualPattern>(initialPattern);
  const [saving, setSaving] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [week, setWeek] = useState<(Slot | null)[]>(Array(7).fill(null));

  const [month, setMonth] = useState(anchorMonth);
  const [year, setYear] = useState(Number(anchorMonth.slice(0, 4)));
  const [yearMonth, setYearMonth] = useState(anchorMonth);
  const [monthMap, setMonthMap] = useState<Record<string, Slot>>({});
  const [yearMap, setYearMap] = useState<Record<string, Slot>>({});
  const [blankAsOff, setBlankAsOff] = useState(false);
  const [brush, setBrush] = useState<Brush>("SHIFT");
  const [brushDraft, setBrushDraft] = useState<ShiftDraft[]>(() => [newShiftDraft()]);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      const today = todayISO();
      setPattern(initialPattern);
      setStartDate(today);
      setEndDate(toISODate(addDays(parseISODate(today), 27)));
      setWeek(Array(7).fill(null));
      setMonth(anchorMonth);
      setYear(Number(anchorMonth.slice(0, 4)));
      setYearMonth(anchorMonth);
      setMonthMap({});
      setYearMap({});
      setBlankAsOff(false);
      setBrush("SHIFT");
      setBrushDraft([newShiftDraft()]);
    }
  }

  const rangeDays = dayCount(startDate, endDate);
  const rangeInvalid = pattern === "WEEKLY" && (rangeDays < 1 || rangeDays > MAX_SLOTS);
  const rangeMessage = pattern !== "WEEKLY" ? "" : rangeDays < 1 ? "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." : rangeDays > MAX_SLOTS ? `Rentang maksimal ${MAX_SLOTS} hari (${rangeDays} hari dipilih).` : "";

  const painterMap = pattern === "YEARLY" ? yearMap : monthMap;
  const setPainterMap = pattern === "YEARLY" ? setYearMap : setMonthMap;
  const paintMonth = pattern === "YEARLY" ? yearMonth : month;

  const slots = useMemo(() => {
    const result: { date: string; isDayOff: boolean; shift: ShiftDraft | null }[] = [];
    if (pattern === "WEEKLY") {
      if (rangeDays < 1 || rangeDays > MAX_SLOTS) return result;
      for (const date of eachISODate(parseISODate(startDate), parseISODate(endDate))) {
        const rule = week[(parseISODate(date).getDay() + 6) % 7];
        if (rule) result.push({ date, ...rule });
      }
      return result;
    }
    const months = pattern === "MONTHLY" ? [month] : Array.from({ length: 12 }, (_, index) => `${year}-${String(index + 1).padStart(2, "0")}`);
    const source = pattern === "MONTHLY" ? monthMap : yearMap;
    for (const key of months) {
      for (const date of datesOfMonth(key)) {
        const slot = source[date];
        if (slot) result.push({ date, ...slot });
        else if (blankAsOff) result.push({ date, isDayOff: true, shift: null });
      }
    }
    return result;
  }, [pattern, startDate, endDate, rangeDays, week, month, year, monthMap, yearMap, blankAsOff]);

  const workCount = slots.filter((slot) => !slot.isDayOff).length;
  const offCount = slots.length - workCount;
  const brushError = brush === "SHIFT" ? draftError(brushDraft[0] ?? newShiftDraft()) : null;
  const brushReady = !brushError;
  const weekError = pattern !== "WEEKLY" ? null : week.map((rule, index) => (rule?.shift ? { index, message: draftError(rule.shift) } : null)).find((item) => item?.message) ?? null;

  function paint(date: string) {
    if (!brushReady) {
      toast({ type: "error", title: "Shift belum lengkap", description: brushError ?? "Lengkapi shift untuk kuas terlebih dahulu." });
      return;
    }
    setPainterMap((current) => {
      const next = { ...current };
      if (brush === "ERASE") delete next[date];
      else next[date] = brush === "OFF" ? { isDayOff: true, shift: null } : { isDayOff: false, shift: brushDraft[0] };
      return next;
    });
  }

  function fillMonth(erase: boolean) {
    if (!erase && !brushReady) {
      toast({ type: "error", title: "Shift belum lengkap", description: brushError ?? "Lengkapi shift untuk kuas terlebih dahulu." });
      return;
    }
    setPainterMap((current) => {
      const next = { ...current };
      for (const date of datesOfMonth(paintMonth)) {
        if (erase || brush === "ERASE") delete next[date];
        else next[date] = brush === "OFF" ? { isDayOff: true, shift: null } : { isDayOff: false, shift: brushDraft[0] };
      }
      return next;
    });
  }

  function setWeekRule(index: number, rule: Slot | null) {
    setWeek((current) => current.map((item, position) => (position === index ? rule : item)));
  }

  function copyToWeekdays(source: ShiftDraft) {
    setWeek((current) => current.map((rule, index) => (index < 5 ? { isDayOff: false, shift: cloneDrafts([source])[0] } : rule)));
  }

  async function handleSubmit() {
    if (!user || slots.length === 0 || slots.length > MAX_SLOTS || rangeInvalid || weekError) return;
    setSaving(true);
    try {
      const response = await apiFetch("/schedules/assignments/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, slots: slots.map((slot) => ({ date: slot.date, isDayOff: slot.isDayOff, shifts: slot.isDayOff || !slot.shift ? [] : [draftToInput(slot.shift)] })) }),
      });
      if (!response.ok) throw new Error(await readError(response));
      toast({ type: "success", title: "Penugasan manual tersimpan", description: `${user.nama} · ${slots.length} tanggal` });
      onSaved();
    } catch (error) {
      toast({ type: "error", title: "Gagal menyimpan penugasan", description: error instanceof Error ? error.message : "Silakan coba kembali." });
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
  const patternHint = PATTERNS.find((item) => item.value === pattern)?.hint;
  const tooMany = slots.length > MAX_SLOTS;

  return (
    <>
      <Modal open={open && Boolean(user)} onClose={() => !saving && onClose()} title="Penugasan Manual" description={user ? `Template khusus untuk ${user.nama} · ${user.employeeCode}` : undefined} width="max-w-3xl" closeDisabled={saving}>
        <div className="space-y-4">
          <div role="tablist" className="inline-flex rounded-lg border border-slate-200 p-0.5 text-sm">
            {PATTERNS.map((item) => (
              <button key={item.value} type="button" role="tab" aria-selected={pattern === item.value} disabled={saving} onClick={() => setPattern(item.value)} className={`rounded-md px-4 py-1.5 font-medium ${pattern === item.value ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{item.label}</button>
            ))}
          </div>
          <p className="text-xs text-slate-500">{patternHint} Hasilnya disimpan sebagai penugasan manual dan menimpa template jabatan pada tanggal terkait.</p>

          {pattern === "WEEKLY" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-slate-600">Berlaku mulai*
                  <input type="date" required value={startDate} disabled={saving} onChange={(event) => { setStartDate(event.target.value); if (endDate < event.target.value) setEndDate(event.target.value); }} className={inputClass} />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-slate-600">Berlaku sampai*
                  <input type="date" required min={startDate} value={endDate} disabled={saving} onChange={(event) => setEndDate(event.target.value)} className={inputClass} />
                </label>
              </div>
              {weekError && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">{WEEKDAY_LONG[weekError.index]}: {weekError.message}</div>}
              {rangeMessage && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">{rangeMessage}</div>}
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {WEEKDAY_LONG.map((label, index) => {
                  const rule = week[index];
                  const mode = !rule ? "NONE" : rule.isDayOff ? "OFF" : "SHIFT";
                  return (
                    <div key={label} className="space-y-2 px-3 py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`text-sm font-medium ${index >= 5 ? "text-red-500" : "text-slate-700"}`}>{label}</span>
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                          {([["NONE", "Tidak diubah"], ["SHIFT", "Shift"], ["OFF", "Libur"]] as const).map(([key, text]) => (
                            <button key={key} type="button" aria-pressed={mode === key} disabled={saving} onClick={() => setWeekRule(index, key === "NONE" ? null : key === "OFF" ? { isDayOff: true, shift: null } : { isDayOff: false, shift: rule?.shift ?? newShiftDraft() })} className={`rounded-md px-3 py-1.5 font-medium ${mode === key ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{text}</button>
                          ))}
                        </div>
                      </div>
                      {rule && !rule.isDayOff && rule.shift && (
                        <div className="space-y-1.5">
                          <ShiftInlineEditor value={[rule.shift]} onChange={(next) => setWeekRule(index, { isDayOff: false, shift: next[0] })} disabled={saving} />
                          {index < 5 && <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={() => copyToWeekdays(rule.shift as ShiftDraft)}>Salin ke Senin–Jumat</Button>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-slate-400">Hari yang dikosongkan tidak diubah (jadwal lama tetap berlaku).</p>
            </div>
          )}

          {pattern !== "WEEKLY" && (
            <div className="space-y-4">
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <p className="text-xs font-medium text-slate-600">Kuas · pilih isi, lalu klik tanggal pada kalender</p>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                    {([["SHIFT", "Shift"], ["OFF", "Libur"], ["ERASE", "Hapus"]] as const).map(([key, label]) => (
                      <button key={key} type="button" aria-pressed={brush === key} onClick={() => setBrush(key)} className={`rounded-md px-3 py-1.5 font-medium ${brush === key ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{label}</button>
                    ))}
                  </div>
                </div>
                {brush === "SHIFT" && <ShiftInlineEditor value={brushDraft} onChange={setBrushDraft} disabled={saving} />}
              </div>

              {pattern === "MONTHLY" ? (
                <label className="block space-y-1.5 text-xs font-medium text-slate-600">Bulan*
                  <input type="month" required value={month} disabled={saving} onChange={(event) => event.target.value && setMonth(event.target.value)} className={`${inputClass} sm:w-56`} />
                </label>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="secondary" disabled={saving} onClick={() => { setYear(year - 1); setYearMonth(`${year - 1}-${yearMonth.slice(5)}`); }} aria-label="Tahun sebelumnya"><ChevronLeft size={15} /></Button>
                    <span className="min-w-16 text-center text-sm font-semibold text-slate-700">{year}</span>
                    <Button size="sm" variant="secondary" disabled={saving} onClick={() => { setYear(year + 1); setYearMonth(`${year + 1}-${yearMonth.slice(5)}`); }} aria-label="Tahun berikutnya"><ChevronRight size={15} /></Button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {Array.from({ length: 12 }, (_, index) => `${year}-${String(index + 1).padStart(2, "0")}`).map((key) => {
                      const filled = Object.keys(yearMap).filter((date) => date.startsWith(key)).length;
                      return (
                        <button key={key} type="button" aria-pressed={yearMonth === key} onClick={() => setYearMonth(key)} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium capitalize ${yearMonth === key ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
                          {monthLabel(key, { month: "short" })}{filled > 0 && <span className={`ml-1 ${yearMonth === key ? "text-blue-100" : "text-blue-600"}`}>·{filled}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold capitalize text-slate-700">{monthLabel(paintMonth)}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" disabled={saving} onClick={() => fillMonth(false)}>Isi semua tanggal</Button>
                  <Button size="sm" variant="ghost" disabled={saving} onClick={() => fillMonth(true)}><Eraser size={13} />Kosongkan bulan</Button>
                </div>
              </div>
              <DatePainter month={paintMonth} map={painterMap} onPaint={paint} canPaint={!saving} />

              <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={blankAsOff} disabled={saving} onChange={(event) => setBlankAsOff(event.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-blue-600" />
                <span>Tanggal tanpa isian pada {pattern === "MONTHLY" ? "bulan" : "tahun"} ini dijadikan libur <span className="text-slate-400">(bila tidak dicentang, tanggal kosong tidak diubah)</span></span>
              </label>
            </div>
          )}

          {tooMany && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">Maksimal {MAX_SLOTS} tanggal sekaligus ({slots.length} dipilih).</div>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">{slots.length === 0 ? "Belum ada tanggal yang akan ditugaskan." : <><b className="text-slate-800">{slots.length}</b> tanggal akan ditulis · {workCount} masuk · {offCount} libur</>}</p>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Batal</Button>
              <Button type="button" loading={saving} disabled={slots.length === 0 || tooMany || rangeInvalid || Boolean(weekError)} onClick={() => void handleSubmit()}>Simpan Penugasan</Button>
            </div>
          </div>
        </div>
      </Modal>

    </>
  );
}
