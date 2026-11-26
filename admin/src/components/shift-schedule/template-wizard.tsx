"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Save } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import type { EmployeeLite } from "@/components/schedules/types";
import { GroupStep } from "./template-group-step";
import { ValidityPicker } from "./template-validity-picker";
import { ReviewStep } from "./template-review";
import { MonthlyEditor, WeeklyEditor, YearlyEditor } from "./template-schedule-editor";
import { buildPayload, buildSteps, cloneGroupSchedule, rangeOf, rangeProblem, seedGroups, validateStep } from "./template-form";
import type { FormValues } from "./template-form";
import { conflictIssues, unitsOf } from "./template-validation";
import type { Issue, OverlapState } from "./template-validation";
import { MODE_OPTIONS, PATTERN_OPTIONS } from "./types";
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

  const stepIndexOf = (target: "info" | "groups" | { unitKey: string }) => {
    if (target === "info") return 0;
    const index = steps.findIndex((item) => item.id === (form.mode === "REGULAR" ? "schedule" : "groups"));
    return index >= 0 ? index : undefined;
  };

  const reviewIssues: Issue[] = useMemo(() => {
    if (!onReview || !range || rangeError) return [];
    const blocking: Issue[] = [];
    steps.forEach((item, index) => {
      if (item.id === "review") return;
      const problem = validateStep(item, form, employeesLoaded || form.mode === "REGULAR");
      if (problem) blocking.push({ level: "error", step: index, message: problem });
    });
    if (blocking.length > 0) return blocking;
    return conflictIssues({ form, range, employees, overlap, editing, stepIndexOf });
  }, [onReview, form, range, steps, employees, employeesLoaded, overlap, editing]);

  const hasBlocking = reviewIssues.some((issue) => issue.level === "error");
  const checking = onReview && overlap.status === "loading";

  function go(index: number) {
    setStepError("");
    if (steps[index]?.id === "review") setOverlap({ status: "loading", templates: [] });
    setStep(index);
    setReached((value) => Math.max(value, index));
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

  function renderScheduleEditor(days: FormValues["days"], dates: FormValues["dates"], onDays: (next: FormValues["days"]) => void, onDates: (next: FormValues["dates"]) => void, scope: string) {
    if (!range || rangeError) return null;
    if (form.pattern === "WEEKLY") return <WeeklyEditor days={days} onChange={onDays} disabled={saving} />;
    if (form.pattern === "MONTHLY") return <MonthlyEditor key={`${scope}_${range.start}_${range.end}`} rangeStart={range.start} rangeEnd={range.end} dates={dates} onChange={onDates} disabled={saving} />;
    return <YearlyEditor key={`${scope}_${form.year}`} year={form.year} rangeStart={range.start} rangeEnd={range.end} dates={dates} onChange={onDates} disabled={saving} />;
  }

  const rangeAlert = rangeError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">{rangeError}</div>;

  function groupSchedule(group: FormValues["groups"][number]) {
    return (
      <div className="space-y-3">
        {form.groups.length > 1 && (
          <label className="flex items-center gap-2 text-xs text-slate-500"><Copy size={13} />Salin jadwal dari
            <select value="" disabled={saving} onChange={(event) => { const source = form.groups.find((item) => item.key === event.target.value); if (source) setForm((currentForm) => ({ ...currentForm, groups: currentForm.groups.map((item) => (item.key === group.key ? cloneGroupSchedule(item, source) : item)) })); }} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-500">
              <option value="">Pilih grup...</option>
              {form.groups.filter((item) => item.key !== group.key).map((item) => <option key={item.key} value={item.key}>{item.name.trim() || "Grup"}</option>)}
            </select>
          </label>
        )}
        {renderScheduleEditor(
          group.days,
          group.dates,
          (days) => setForm((currentForm) => ({ ...currentForm, groups: currentForm.groups.map((item) => (item.key === group.key ? { ...item, days } : item)) })),
          (dates) => setForm((currentForm) => ({ ...currentForm, groups: currentForm.groups.map((item) => (item.key === group.key ? { ...item, dates } : item)) })),
          group.key,
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
      <nav aria-label="Langkah pembuatan template" className="-mx-1 shrink-0 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
        <ol className="flex min-w-max items-center gap-1.5">
          {steps.map((item, index) => {
            const visited = index <= reached && index !== safeStep;
            const done = visited;
            const clickable = visited && !saving;
            const isCurrent = index === safeStep;
            return (
              <li key={`${item.id}-${index}`} className="flex items-center gap-1.5">
                {index > 0 && <span aria-hidden="true" className="h-px w-4 bg-slate-200" />}
                <button type="button" disabled={!clickable} onClick={() => go(index)} aria-current={isCurrent ? "step" : undefined} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${isCurrent ? "border-blue-600 bg-blue-50 text-blue-700" : done ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "border-slate-200 bg-white text-slate-500"} disabled:cursor-default`}>
                  <span className={`flex size-5 items-center justify-center rounded-full text-[11px] font-bold ${isCurrent ? "bg-blue-600 text-white" : done ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"}`}>{done ? <Check size={12} /> : index + 1}</span>
                  <span className="max-w-40 truncate">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="-mx-1 min-h-0 flex-1 space-y-5 overflow-y-auto px-1 pb-1 [scrollbar-width:thin]">
        {current.id === "info" && (<>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-medium text-slate-600">Nama Template*
              <input required minLength={2} maxLength={100} value={form.name} onChange={(event) => patchForm({ name: event.target.value })} placeholder="Contoh: Customer Service Triwulan 1" className={inputClass} />
            </label>
            {jabatanField}
          </div>
          <label className="block space-y-1.5 text-xs font-medium text-slate-600">Deskripsi <span className="font-normal text-slate-400">(opsional)</span>
            <textarea maxLength={500} rows={2} value={form.description} onChange={(event) => patchForm({ description: event.target.value })} className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>
          <label className="block space-y-1.5 text-xs font-medium text-slate-600">Tipe Template*
            <select value={form.pattern} disabled={saving} onChange={(event) => changePattern(event.target.value as TemplatePattern)} className={inputClass}>
              {PATTERN_OPTIONS.map((option) => <option key={option.value} value={option.value}>{PATTERN_LABEL[option.value]}</option>)}
            </select>
            {patternHint && <span className="block text-[11px] font-normal text-slate-500">{patternHint}</span>}
          </label>
          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-slate-600">Tipe Jadwal*</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MODE_OPTIONS.map((option) => (
                <label key={option.value} className={`cursor-pointer rounded-xl border p-3 transition ${form.mode === option.value ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                  <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <input type="radio" name="mode" value={option.value} checked={form.mode === option.value} disabled={saving} onChange={() => changeMode(option.value)} className="size-4 accent-blue-600" />{option.label}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">{option.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </>)}

        {current.id === "schedule" && (<>
          <div className="max-w-md"><ValidityPicker form={form} onChange={patchForm} disabled={saving} /></div>
          {rangeAlert}
          <p className="text-xs text-slate-500">Atur shift untuk seluruh pegawai jabatan <b className="text-slate-700">{jabatanName}</b>.</p>
          {renderScheduleEditor(form.days, form.dates, (days) => patchForm({ days }), (dates) => patchForm({ dates }), "regular")}
        </>)}

        {current.id === "groups" && (<>
          <div className="max-w-md"><ValidityPicker form={form} onChange={patchForm} disabled={saving} /></div>
          {rangeAlert}
          <GroupStep groups={form.groups} employees={employees} loading={needEmployees && !employeesLoaded} error={employeesError} notice={notice} onChange={(groups) => patchForm({ groups })} disabled={saving} renderSchedule={groupSchedule} />
        </>)}

        {current.id === "review" && range && (
          <ReviewStep form={form} range={range} units={unitsOf(form)} jabatanName={jabatanName} issues={reviewIssues} checking={checking} onGoToStep={go} />
        )}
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
