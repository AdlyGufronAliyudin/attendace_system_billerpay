"use client";

import { RequiredMark } from "@/shared/components/ui/required-mark";
import { schedulesApi } from "@/features/schedules/api/schedules-api";
import { toErrorMessage } from "@/shared/api/api-client";
import { useMemo, useState } from "react";
import { CalendarOff, Eraser } from "lucide-react";
import { addDays, eachISODate, parseISODate, toISODate, todayISO } from "@/shared/lib/dates";
import { BlankCell, CalendarGrid } from "@/shared/components/calendar/calendar-grid";
import { CALENDAR_THEME } from "@/shared/components/calendar/calendar-theme";
import { DayTile } from "@/shared/components/calendar/day-tile";
import { Button } from "@/shared/components/ui/button";
import { fieldClass } from "@/shared/components/ui/field-styles";
import { SegmentedTabs } from "@/shared/components/ui/segmented-tabs";
import { Modal } from "@/shared/components/ui/modal";
import { cloneDrafts, draftError, draftToInput, newShiftDraft } from "@/features/shift-templates/types";
import type { ShiftDraft } from "@/features/shift-templates/types";
import { ShiftInlineEditor } from "@/features/shift-templates/components/shift-inline-editor";
import { useToast } from "@/shared/providers/toast-provider";
import { datesOfMonth, monthGrid } from "@/features/schedules/utils/month-grid";
import { monthLabel } from "@/shared/lib/dates";
import type { EmployeeLite } from "@/features/schedules/types";

export type ManualPattern = "WEEKLY" | "MONTHLY";

type Slot = { isDayOff: boolean; shift: ShiftDraft | null };
type Brush = "SHIFT" | "OFF" | "ERASE";

const MAX_SLOTS = 366;
const WEEKDAY_LONG = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

const PATTERNS: { value: ManualPattern; label: string; hint: string }[] = [
  { value: "WEEKLY", label: "Mingguan", hint: "Satu pola 7 hari yang diulang setiap minggu pada rentang tanggal." },
  { value: "MONTHLY", label: "Bulanan", hint: "Atur jadwal tanggal demi tanggal untuk satu bulan." },
];

function dayCount(start: string, end: string) {
  if (!start || !end) return 0;
  return Math.round((new Date(`${end}T00:00:00Z`).getTime() - new Date(`${start}T00:00:00Z`).getTime()) / 86_400_000) + 1;
}

function slotChips(slot: Slot | undefined) {
  if (!slot) return [];
  if (slot.isDayOff || !slot.shift) return [{ key: "off", label: "Libur", color: CALENDAR_THEME.offColor, icon: CalendarOff }];
  return [{ key: "shift", label: slot.shift.name, detail: `${slot.shift.startTime}–${slot.shift.endTime}`, color: slot.shift.color }];
}

function DatePainter({ month, map, onPaint, canPaint }: { month: string; map: Record<string, Slot>; onPaint: (date: string) => void; canPaint: boolean }) {
  const grid = useMemo(() => monthGrid(month), [month]);
  return (
    <CalendarGrid>
      {grid.map((date) => {
        const day = Number(date.slice(8));
        if (!date.startsWith(month)) return <BlankCell key={date} />;
        return <DayTile key={date} day={day} chips={slotChips(map[date])} emptyText="Tidak diubah" disabled={!canPaint} label={`Tanggal ${day}`} onClick={() => onPaint(date)} />;
      })}
    </CalendarGrid>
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
  const [monthMap, setMonthMap] = useState<Record<string, Slot>>({});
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
      setMonthMap({});
      setBlankAsOff(false);
      setBrush("SHIFT");
      setBrushDraft([newShiftDraft()]);
    }
  }

  const rangeDays = dayCount(startDate, endDate);
  const rangeInvalid = pattern === "WEEKLY" && (rangeDays < 1 || rangeDays > MAX_SLOTS);
  const rangeMessage = pattern !== "WEEKLY" ? "" : rangeDays < 1 ? "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." : rangeDays > MAX_SLOTS ? `Rentang maksimal ${MAX_SLOTS} hari (${rangeDays} hari dipilih).` : "";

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
    for (const date of datesOfMonth(month)) {
      const slot = monthMap[date];
      if (slot) result.push({ date, ...slot });
      else if (blankAsOff) result.push({ date, isDayOff: true, shift: null });
    }
    return result;
  }, [pattern, startDate, endDate, rangeDays, week, month, monthMap, blankAsOff]);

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
    setMonthMap((current) => {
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
    setMonthMap((current) => {
      const next = { ...current };
      for (const date of datesOfMonth(month)) {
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
      await schedulesApi.bulkAssign({ userId: user.id, slots: slots.map((slot) => ({ date: slot.date, isDayOff: slot.isDayOff, shifts: slot.isDayOff || !slot.shift ? [] : [draftToInput(slot.shift)] })) });
      toast({ type: "success", title: "Penugasan manual tersimpan", description: `${user.nama} · ${slots.length} tanggal` });
      onSaved();
    } catch (error) {
      toast({ type: "error", title: "Gagal menyimpan penugasan", description: toErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  const patternHint = PATTERNS.find((item) => item.value === pattern)?.hint;
  const tooMany = slots.length > MAX_SLOTS;

  return (
    <>
      <Modal open={open && Boolean(user)} onClose={() => !saving && onClose()} title="Penugasan Manual" description={user ? `Template khusus untuk ${user.nama} · ${user.employeeCode}` : undefined} width="max-w-3xl" closeDisabled={saving}>
        <div className="space-y-4">
          <SegmentedTabs options={PATTERNS} value={pattern} onChange={(value) => { if (!saving) setPattern(value); }} />
          <p className="text-xs text-slate-500">{patternHint} Hasilnya disimpan sebagai penugasan manual dan menimpa template jabatan pada tanggal terkait.</p>

          {pattern === "WEEKLY" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-slate-600">Berlaku mulai<RequiredMark />
                  <input type="date" required value={startDate} disabled={saving} onChange={(event) => { setStartDate(event.target.value); if (endDate < event.target.value) setEndDate(event.target.value); }} className={fieldClass} />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-slate-600">Berlaku sampai<RequiredMark />
                  <input type="date" required min={startDate} value={endDate} disabled={saving} onChange={(event) => setEndDate(event.target.value)} className={fieldClass} />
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
                            <button key={key} type="button" aria-pressed={mode === key} disabled={saving} onClick={() => setWeekRule(index, key === "NONE" ? null : key === "OFF" ? { isDayOff: true, shift: null } : { isDayOff: false, shift: rule?.shift ?? newShiftDraft() })} className={`rounded-md px-3 py-1.5 font-medium ${mode === key ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{text}</button>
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
              <p className="text-xs text-slate-500">Hari yang dikosongkan tidak diubah (jadwal lama tetap berlaku).</p>
            </div>
          )}

          {pattern !== "WEEKLY" && (
            <div className="space-y-4">
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <p className="text-xs font-medium text-slate-600">Kuas · pilih isi, lalu klik tanggal pada kalender</p>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                    {([["SHIFT", "Shift"], ["OFF", "Libur"], ["ERASE", "Hapus"]] as const).map(([key, label]) => (
                      <button key={key} type="button" aria-pressed={brush === key} onClick={() => setBrush(key)} className={`rounded-md px-3 py-1.5 font-medium ${brush === key ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{label}</button>
                    ))}
                  </div>
                </div>
                {brush === "SHIFT" && <ShiftInlineEditor value={brushDraft} onChange={setBrushDraft} disabled={saving} />}
              </div>

              <label className="block space-y-1.5 text-xs font-medium text-slate-600">Bulan<RequiredMark />
                <input type="month" required value={month} disabled={saving} onChange={(event) => event.target.value && setMonth(event.target.value)} className={`${fieldClass} sm:w-56`} />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold capitalize text-slate-700">{monthLabel(month)}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" disabled={saving} onClick={() => fillMonth(false)}>Isi semua tanggal</Button>
                  <Button size="sm" variant="ghost" disabled={saving} onClick={() => fillMonth(true)}><Eraser size={13} />Kosongkan bulan</Button>
                </div>
              </div>
              <DatePainter month={month} map={monthMap} onPaint={paint} canPaint={!saving} />

              <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={blankAsOff} disabled={saving} onChange={(event) => setBlankAsOff(event.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-brand-600" />
                <span>Tanggal tanpa isian pada bulan ini dijadikan libur <span className="text-slate-500">(bila tidak dicentang, tanggal kosong tidak diubah)</span></span>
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
