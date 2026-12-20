"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { ArrowLeft, ArrowRight, Briefcase, CalendarRange, Save } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import type { EmployeeLite } from "@/components/schedules/types";
import { GroupStep } from "./template-group-step";
import { ValidityPicker } from "./template-validity-picker";
import { ReviewStep } from "./template-review";
import { TemplateStepper } from "./template-stepper";
import { MonthlyEditor, WeeklyEditor, YearlyEditor } from "./template-schedule-editor";
import { buildPayload, buildSteps, periodLabel, rangeOf, rangeProblem, seedGroups, validateStep } from "./template-form";
import type { FormValues } from "./template-form";
import { conflictIssues, unitsOf } from "./template-validation";
import type { Issue, OverlapState } from "./template-validation";
import { MODE_OPTIONS, PATTERN_OPTIONS, rangeSpan } from "./types";
import type { ScheduleTemplate, TemplateMode, TemplateListResponse, TemplatePattern } from "./types";

const inputClass = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const PATTERN_LABEL: Record<TemplatePattern, string> = { WEEKLY: "Per Minggu", MONTHLY: "Per Bulan", YEARLY: "Per Tahun" };

type EmployeeState = { jabatanId: string; list: EmployeeLite[] | null; error: string };

async function fetchEmployees(jabatanId: string): Promise<EmployeeLite[]> {
  const result: EmployeeLite[] = [];
  for (let page = 1; page <= 20; page += 1) {
    const params = new URLSearchParams({ page: String(page), limit: "100", role: "PEGAWAI", status: "ACTIVE", jabatanId });
    const response = await apiFetch(`/users?${params.toString()}`);
    if (!response.ok) throw new Error(await readError(response));
    const body = (await response.json()) as { data: EmployeeLite[]; meta: { totalPages: number } };
    result.push(...body.data);
    if (page >= body.meta.totalPages) break;
  }
  return result;
}

/** Kotak bagian pada langkah 1: judul + petunjuk singkat agar tiap kelompok isian jelas fungsinya. */
function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-slate-200 p-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export function TemplateWizard({
  form,
  setForm,
  editing,
  saving,
  jabatanField,
  jabatanName,
  onCancel,
  onSave,
}: {
  form: FormValues;
  setForm: Dispatch<SetStateAction<FormValues>>;
  editing: ScheduleTemplate | null;
  saving: boolean;
  jabatanField: ReactNode;
  jabatanName: string;
  onCancel: () => void;
  onSave: (payload: Record<string, unknown>) => void;
}) {
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [stepError, setStepError] = useState("");
  const [notice, setNotice] = useState("");
  const [employeeState, setEmployeeState] = useState<EmployeeState>({ jabatanId: "", list: null, error: "" });
  const [overlap, setOverlap] = useState<OverlapState>({ status: "idle", templates: [] });

  const formRef = useRef(form);
  useEffect(() => { formRef.current = form; }, [form]);

  const steps = useMemo(() => buildSteps(form), [form]);
  const safeStep = Math.min(step, steps.length - 1);
  const current = steps[safeStep];
  const isLast = safeStep === steps.length - 1;
  const range = rangeOf(form);
  const rangeError = rangeProblem(form);

  const needEmployees = form.mode === "GROUP_ROTATION" && Boolean(form.jabatanId);
  const employeesLoaded = employeeState.jabatanId === form.jabatanId && (employeeState.list !== null || employeeState.error !== "");
  useEffect(() => {
    if (!needEmployees || employeesLoaded) return;
    let active = true;
    const jabatanId = form.jabatanId;
    fetchEmployees(jabatanId)
      .then((list) => {
        if (!active) return;
        setEmployeeState({ jabatanId, list, error: "" });
        const valid = new Set(list.map((employee) => employee.id));
        const removed = formRef.current.groups.reduce((total, group) => total + group.memberIds.filter((id) => !valid.has(id)).length, 0);
        if (removed > 0) {
          setForm((currentForm) => ({ ...currentForm, groups: currentForm.groups.map((group) => ({ ...group, memberIds: group.memberIds.filter((id) => valid.has(id)) })) }));
          setNotice(`${removed} anggota dikeluarkan dari grup karena sudah nonaktif atau tidak lagi berjabatan ini.`);
        }
      })
      .catch((cause) => { if (active) setEmployeeState({ jabatanId, list: null, error: cause instanceof Error ? cause.message : "Gagal memuat pegawai." }); });
    return () => { active = false; };
  }, [needEmployees, employeesLoaded, form.jabatanId, setForm]);

  const employees = employeeState.jabatanId === form.jabatanId ? employeeState.list : null;
  const employeesError = employeeState.jabatanId === form.jabatanId ? employeeState.error : "";

  const onReview = current.id === "review";
  const jabatanId = form.jabatanId;
  useEffect(() => {
    if (!onReview || !jabatanId) return;
    let active = true;
    const params = new URLSearchParams({ page: "1", limit: "100", status: "ACTIVE", jabatanId });
    apiFetch(`/schedule-templates?${params.toString()}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response));
        const body = (await response.json()) as TemplateListResponse;
        if (active) setOverlap({ status: "ready", templates: body.data });
      })
      .catch(() => { if (active) setOverlap({ status: "error", templates: [] }); });
    return () => { active = false; };
  }, [onReview, jabatanId]);

  const stepIndexOf = useCallback((target: "info" | "groups" | { unitKey: string }) => {
    if (target === "info") return 0;
    const index = steps.findIndex((item) => item.id === (form.mode === "REGULAR" ? "schedule" : "groups"));
    return index >= 0 ? index : undefined;
  }, [steps, form.mode]);

  const reviewIssues: Issue[] = useMemo(() => {
    if (!onReview) return [];
    // Masa berlaku kini diisi di langkah 1; bila tidak valid, tahan penyimpanan dan arahkan ke sana.
    if (!range || rangeError) return [{ level: "error", step: 0, message: rangeError ?? "Masa berlaku jadwal belum lengkap." }];
    const blocking: Issue[] = [];
    steps.forEach((item, index) => {
      if (item.id === "review") return;
      const problem = validateStep(item, form, employeesLoaded || form.mode === "REGULAR");
      if (problem) blocking.push({ level: "error", step: index, message: problem });
    });
    if (blocking.length > 0) return blocking;
    return conflictIssues({ form, range, employees, overlap, editing, stepIndexOf });
  }, [onReview, form, range, rangeError, steps, employees, employeesLoaded, overlap, editing, stepIndexOf]);

  const hasBlocking = reviewIssues.some((issue) => issue.level === "error");
  const checking = onReview && overlap.status === "loading";

  function go(index: number) {
    setStepError("");
    if (steps[index]?.id === "review") setOverlap({ status: "loading", templates: [] });
    setStep(index);
    setReached((value) => Math.max(value, index));
  }

  /** Dipakai stepper: mundur bebas, maju hanya jika langkah-langkah di antaranya masih valid. */
  function jump(index: number) {
    if (index <= safeStep) return go(index);
    const loaded = employeesLoaded || form.mode === "REGULAR";
    for (let position = safeStep; position < index; position += 1) {
      const problem = validateStep(steps[position], form, loaded);
      if (problem) {
        setStep(position);
        setStepError(problem);
        return;
      }
    }
    go(index);
  }

  function next() {
    const problem = validateStep(current, form, employeesLoaded);
    if (problem) {
      setStepError(problem);
      return;
    }
    go(safeStep + 1);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isLast) return next();
    if (hasBlocking || checking || saving) return;
    onSave(buildPayload(form));
  }

  function changeMode(mode: TemplateMode) {
    setForm((currentForm) => {
      if (currentForm.mode === mode) return currentForm;
      return { ...currentForm, mode, groups: mode === "GROUP_ROTATION" && currentForm.groups.length === 0 ? seedGroups() : currentForm.groups };
    });
    setReached(0);
  }

  function changePattern(pattern: TemplatePattern) {
    setForm((currentForm) => (currentForm.pattern === pattern ? currentForm : { ...currentForm, pattern }));
  }

  const patchForm = (patch: Partial<FormValues>) => setForm((currentForm) => ({ ...currentForm, ...patch }));
  const patternHint = PATTERN_OPTIONS.find((option) => option.value === form.pattern)?.hint;
  const span = range ? rangeSpan(range.start, range.end) : null;

  function renderScheduleEditor(days: FormValues["days"], dates: FormValues["dates"], onDays: (next: FormValues["days"]) => void, onDates: (next: FormValues["dates"]) => void, scope: string) {
    if (!range || rangeError) return null;
    if (form.pattern === "WEEKLY") return <WeeklyEditor days={days} onChange={onDays} disabled={saving} />;
    if (form.pattern === "MONTHLY") return <MonthlyEditor key={scope} rangeStart={range.start} rangeEnd={range.end} dates={dates} onChange={onDates} disabled={saving} />;
    return <YearlyEditor key={`${scope}_${form.year}`} year={form.year} rangeStart={range.start} rangeEnd={range.end} dates={dates} onChange={onDates} disabled={saving} />;
  }

  const rangeAlert = rangeError && <div role="alert" className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">{rangeError}</div>;

  function groupSchedule(group: FormValues["groups"][number]) {
    return renderScheduleEditor(
      group.days,
      group.dates,
      (days) => setForm((currentForm) => ({ ...currentForm, groups: currentForm.groups.map((item) => (item.key === group.key ? { ...item, days } : item)) })),
      (dates) => setForm((currentForm) => ({ ...currentForm, groups: currentForm.groups.map((item) => (item.key === group.key ? { ...item, dates } : item)) })),
      group.key,
    );
  }

  const showContext = current.id === "schedule" || current.id === "groups";

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
      <TemplateStepper steps={steps} current={safeStep} reached={reached} onSelect={jump} disabled={saving} />

      {showContext && (
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5"><Briefcase size={13} className="text-slate-400" aria-hidden="true" /><b className="font-semibold text-slate-800">{jabatanName || "-"}</b></span>
          <span className="inline-flex items-center gap-1.5"><CalendarRange size={13} className="text-slate-400" aria-hidden="true" />{PATTERN_LABEL[form.pattern]} · {periodLabel(form)}{span && <span className="text-slate-400"> ({span.days} hari)</span>}</span>
          <button type="button" onClick={() => go(0)} disabled={saving} className="ml-auto font-semibold text-blue-700 hover:underline disabled:opacity-50">Ubah di langkah 1</button>
        </div>
      )}

      <div className={`-mx-1 min-h-0 flex-1 px-1 pb-1 [scrollbar-width:thin] ${current.id === "groups" ? "flex flex-col gap-3 overflow-y-auto lg:overflow-hidden" : "space-y-5 overflow-y-auto"}`}>
        {current.id === "info" && (
          <div className="space-y-4">
            <Section title="Informasi dasar" hint="Beri nama penugasan dan pilih jabatan yang akan mengikuti jadwal ini.">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-slate-600">Nama template*
                  <input required minLength={2} maxLength={100} value={form.name} onChange={(event) => patchForm({ name: event.target.value })} placeholder="Contoh: Customer Service Triwulan 1" className={inputClass} />
                </label>
                {jabatanField}
              </div>
              <label className="block space-y-1.5 text-xs font-medium text-slate-600">Deskripsi <span className="font-normal text-slate-400">(opsional)</span>
                <textarea maxLength={500} rows={2} value={form.description} onChange={(event) => patchForm({ description: event.target.value })} className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </label>
            </Section>

            <Section title="Pola & masa berlaku" hint="Pilih cara jadwal berulang, lalu tentukan kapan jadwal ini mulai dan berhenti berlaku.">
              <fieldset className="space-y-1.5">
                <legend className="text-xs font-medium text-slate-600">Tipe template*</legend>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                  {PATTERN_OPTIONS.map((option) => {
                    const active = form.pattern === option.value;
                    return (
                      <label key={option.value} className={`cursor-pointer rounded-md px-3 py-2 text-center text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-500 ${active ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-800"} ${saving ? "cursor-not-allowed opacity-60" : ""}`}>
                        <input type="radio" name="pattern" value={option.value} checked={active} disabled={saving} onChange={() => changePattern(option.value)} className="sr-only" />
                        {PATTERN_LABEL[option.value]}
                      </label>
                    );
                  })}
                </div>
                {patternHint && <p className="text-[11px] text-slate-500">{patternHint}</p>}
              </fieldset>
              <ValidityPicker form={form} onChange={patchForm} disabled={saving} />
              {rangeAlert}
            </Section>

            <Section title="Tipe jadwal" hint="Tentukan apakah semua pegawai memakai satu jadwal, atau dibagi ke beberapa grup dengan shift berbeda.">
              <fieldset>
                <legend className="sr-only">Tipe jadwal*</legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {MODE_OPTIONS.map((option) => (
                    <label key={option.value} className={`cursor-pointer rounded-xl border p-3 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-500 ${form.mode === option.value ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                      <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <input type="radio" name="mode" value={option.value} checked={form.mode === option.value} disabled={saving} onChange={() => changeMode(option.value)} className="size-4 accent-blue-600" />{option.label}
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">{option.hint}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </Section>
          </div>
        )}

        {current.id === "schedule" && (<>
          {rangeAlert}
          {renderScheduleEditor(form.days, form.dates, (days) => patchForm({ days }), (dates) => patchForm({ dates }), "regular")}
        </>)}

        {current.id === "groups" && (<>
          {rangeAlert}
          <GroupStep groups={form.groups} pattern={form.pattern} range={range ?? { start: "0000-01-01", end: "9999-12-31" }} employees={employees} loading={needEmployees && !employeesLoaded} error={employeesError} notice={notice} onChange={(groups) => patchForm({ groups })} disabled={saving} renderSchedule={groupSchedule} />
        </>)}

        {current.id === "review" && (range
          ? <ReviewStep form={form} range={range} units={unitsOf(form)} jabatanName={jabatanName} issues={reviewIssues} checking={checking} onGoToStep={go} />
          : <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"><span>{rangeError ?? "Masa berlaku jadwal belum lengkap."}</span><button type="button" onClick={() => go(0)} className="shrink-0 font-semibold underline underline-offset-2">Perbaiki</button></div>)}
      </div>

      {stepError && <div role="alert" className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{stepError}</div>}

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>Batal</Button>
        <div className="flex gap-2">
          {safeStep > 0 && <Button type="button" variant="secondary" onClick={() => go(safeStep - 1)} disabled={saving}><ArrowLeft size={15} />Kembali</Button>}
          {isLast
            ? <Button type="submit" loading={saving} disabled={hasBlocking || checking}><Save size={15} />{editing ? "Simpan Perubahan" : "Buat Template"}</Button>
            : <Button type="submit" disabled={saving}>Lanjut<ArrowRight size={15} /></Button>}
        </div>
      </div>
    </form>
  );
}
