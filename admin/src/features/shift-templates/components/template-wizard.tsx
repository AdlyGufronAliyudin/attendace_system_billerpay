"use client";

import { RequiredMark } from "@/shared/components/ui/required-mark";
import { fieldClass } from "@/shared/components/ui/field-styles";
import { shiftTemplatesApi } from "@/features/shift-templates/api/shift-templates-api";
import { apiRequest } from "@/shared/api/api-client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CalendarRange,
  Save,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import type { EmployeeLite } from "@/features/schedules/types";
import { GroupStep } from "@/features/shift-templates/components/template-group-step";
import { ValidityPicker } from "@/features/shift-templates/components/template-validity-picker";
import { ReviewStep } from "@/features/shift-templates/components/template-review";
import { TemplateStepper } from "@/features/shift-templates/components/template-stepper";
import {
  MonthlyEditor,
  WeeklyEditor,
} from "@/features/shift-templates/components/template-schedule-editor";
import {
  buildPayload,
  buildSteps,
  periodLabel,
  rangeOf,
  rangeProblem,
  seedGroups,
  validateStep,
} from "@/features/shift-templates/utils/template-form";
import type { FormValues } from "@/features/shift-templates/utils/template-form";
import {
  conflictIssues,
  unitsOf,
} from "@/features/shift-templates/utils/template-validation";
import type {
  Issue,
  OverlapState,
} from "@/features/shift-templates/utils/template-validation";
import {
  MODE_OPTIONS,
  PATTERN_OPTIONS,
  rangeSpan,
} from "@/features/shift-templates/types";
import type {
  ScheduleTemplate,
  TemplateMode,
  TemplatePattern,
} from "@/features/shift-templates/types";

const PATTERN_LABEL: Record<TemplatePattern, string> = {
  WEEKLY: "Per hari",
  MONTHLY: "Per tanggal",
};

type EmployeeState = {
  jabatanId: string;
  list: EmployeeLite[] | null;
  error: string;
};

async function fetchEmployees(jabatanId: string): Promise<EmployeeLite[]> {
  const result: EmployeeLite[] = [];
  for (let page = 1; page <= 20; page += 1) {
    const params = new URLSearchParams({
      page: String(page),
      limit: "100",
      role: "PEGAWAI",
      status: "ACTIVE",
      jabatanId,
    });
    const body = await apiRequest<{
      data: EmployeeLite[];
      meta: { totalPages: number };
    }>(`/users?${params.toString()}`);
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
  const [employeeState, setEmployeeState] = useState<EmployeeState>({
    jabatanId: "",
    list: null,
    error: "",
  });
  const [overlap, setOverlap] = useState<OverlapState>({
    status: "idle",
    templates: [],
  });

  const formRef = useRef(form);
  useEffect(() => {
    formRef.current = form;
  }, [form]);

  const steps = useMemo(() => buildSteps(form), [form]);
  const safeStep = Math.min(step, steps.length - 1);
  const current = steps[safeStep];
  const isLast = safeStep === steps.length - 1;
  const range = rangeOf(form);
  const rangeError = rangeProblem(form);

  const needEmployees =
    form.mode === "GROUP_ROTATION" && Boolean(form.jabatanId);
  const employeesLoaded =
    employeeState.jabatanId === form.jabatanId &&
    (employeeState.list !== null || employeeState.error !== "");
  useEffect(() => {
    if (!needEmployees || employeesLoaded) return;
    let active = true;
    const jabatanId = form.jabatanId;
    fetchEmployees(jabatanId)
      .then((list) => {
        if (!active) return;
        setEmployeeState({ jabatanId, list, error: "" });
        const valid = new Set(list.map((employee) => employee.id));
        const removed = formRef.current.groups.reduce(
          (total, group) =>
            total + group.memberIds.filter((id) => !valid.has(id)).length,
          0,
        );
        if (removed > 0) {
          setForm((currentForm) => ({
            ...currentForm,
            groups: currentForm.groups.map((group) => ({
              ...group,
              memberIds: group.memberIds.filter((id) => valid.has(id)),
            })),
          }));
          setNotice(
            `${removed} anggota dikeluarkan dari grup karena sudah nonaktif atau tidak lagi berjabatan ini.`,
          );
        }
      })
      .catch((cause) => {
        if (active)
          setEmployeeState({
            jabatanId,
            list: null,
            error:
              cause instanceof Error ? cause.message : "Gagal memuat pegawai.",
          });
      });
    return () => {
      active = false;
    };
  }, [needEmployees, employeesLoaded, form.jabatanId, setForm]);

  const employees =
    employeeState.jabatanId === form.jabatanId ? employeeState.list : null;
  const employeesError =
    employeeState.jabatanId === form.jabatanId ? employeeState.error : "";

  const onReview = current.id === "review";
  const jabatanId = form.jabatanId;
  useEffect(() => {
    if (!onReview || !jabatanId) return;
    let active = true;
    const params = new URLSearchParams({
      page: "1",
      limit: "100",
      status: "ACTIVE",
      jabatanId,
    });
    shiftTemplatesApi
      .list(params)
      .then((body) => {
        if (active) setOverlap({ status: "ready", templates: body.data });
      })
      .catch(() => {
        if (active) setOverlap({ status: "error", templates: [] });
      });
    return () => {
      active = false;
    };
  }, [onReview, jabatanId]);

  const stepIndexOf = useCallback(
    (target: "info" | "groups" | { unitKey: string }) => {
      if (target === "info") return 0;
      const index = steps.findIndex(
        (item) => item.id === (form.mode === "REGULAR" ? "schedule" : "groups"),
      );
      return index >= 0 ? index : undefined;
    },
    [steps, form.mode],
  );

  const reviewIssues: Issue[] = useMemo(() => {
    if (!onReview) return [];
    if (!range || rangeError)
      return [
        {
          level: "error",
          step: 0,
          message: rangeError ?? "Masa berlaku jadwal belum lengkap.",
        },
      ];
    const blocking: Issue[] = [];
    steps.forEach((item, index) => {
      if (item.id === "review") return;
      const problem = validateStep(
        item,
        form,
        employeesLoaded || form.mode === "REGULAR",
      );
      if (problem)
        blocking.push({ level: "error", step: index, message: problem });
    });
    if (blocking.length > 0) return blocking;
    return conflictIssues({
      form,
      range,
      employees,
      overlap,
      editing,
      stepIndexOf,
    });
  }, [
    onReview,
    form,
    range,
    rangeError,
    steps,
    employees,
    employeesLoaded,
    overlap,
    editing,
    stepIndexOf,
  ]);

  const hasBlocking = reviewIssues.some((issue) => issue.level === "error");
  const checking = onReview && overlap.status === "loading";

  function go(index: number) {
    setStepError("");
    if (steps[index]?.id === "review")
      setOverlap({ status: "loading", templates: [] });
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
      return {
        ...currentForm,
        mode,
        groups:
          mode === "GROUP_ROTATION" && currentForm.groups.length === 0
            ? seedGroups()
            : currentForm.groups,
      };
    });
    setReached(0);
  }

  function changePattern(pattern: TemplatePattern) {
    setForm((currentForm) =>
      currentForm.pattern === pattern
        ? currentForm
        : { ...currentForm, pattern },
    );
  }

  const patchForm = (patch: Partial<FormValues>) =>
    setForm((currentForm) => ({ ...currentForm, ...patch }));
  const patternHint = PATTERN_OPTIONS.find(
    (option) => option.value === form.pattern,
  )?.hint;
  const span = range ? rangeSpan(range.start, range.end) : null;

  function renderScheduleEditor(
    days: FormValues["days"],
    dates: FormValues["dates"],
    onDays: (next: FormValues["days"]) => void,
    onDates: (next: FormValues["dates"]) => void,
    scope: string,
    showPatternSummary = true,
  ) {
    if (!range || rangeError) return null;
    if (form.pattern === "WEEKLY") {
      return (
        <WeeklyEditor
          days={days}
          onChange={onDays}
          disabled={saving}
          showPatternSummary={showPatternSummary}
        />
      );
    }
    return (
      <MonthlyEditor
        key={scope}
        rangeStart={range.start}
        rangeEnd={range.end}
        dates={dates}
        onChange={onDates}
        disabled={saving}
      />
    );
  }

  const rangeAlert = rangeError && (
    <div
      role="alert"
      className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
    >
      {rangeError}
    </div>
  );

  function groupSchedule(group: FormValues["groups"][number]) {
    return renderScheduleEditor(
      group.days,
      group.dates,
      (days) =>
        setForm((currentForm) => ({
          ...currentForm,
          groups: currentForm.groups.map((item) =>
            item.key === group.key ? { ...item, days } : item,
          ),
        })),
      (dates) =>
        setForm((currentForm) => ({
          ...currentForm,
          groups: currentForm.groups.map((item) =>
            item.key === group.key ? { ...item, dates } : item,
          ),
        })),
      group.key,
      false,
    );
  }

  const showContext = current.id === "schedule" || current.id === "groups";

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col gap-4"
    >
      <TemplateStepper
        steps={steps}
        current={safeStep}
        reached={reached}
        onSelect={jump}
        disabled={saving}
      />

      {showContext && (
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Briefcase
              size={13}
              className="text-slate-500"
              aria-hidden="true"
            />
            <b className="font-semibold text-slate-800">{jabatanName || "-"}</b>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarRange
              size={13}
              className="text-slate-500"
              aria-hidden="true"
            />
            {PATTERN_LABEL[form.pattern]} · {periodLabel(form)}
            {span && (
              <span className="text-slate-500"> ({span.days} hari)</span>
            )}
          </span>
          <button
            type="button"
            onClick={() => go(0)}
            disabled={saving}
            className="ml-auto font-semibold text-brand-700 hover:underline disabled:opacity-50"
          >
            Ubah di langkah 1
          </button>
        </div>
      )}

      <div
        className={`-mx-1 min-h-0 flex-1 px-1 pb-1 scrollbar-thin ${current.id === "groups" ? "flex flex-col gap-3 overflow-y-auto lg:overflow-hidden" : "space-y-4 overflow-y-auto"}`}
      >
        {current.id === "info" && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs font-medium text-slate-600">
                Nama Template
                <RequiredMark />
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={form.name}
                  onChange={(event) => patchForm({ name: event.target.value })}
                  placeholder="Contoh: Customer Service Triwulan 1"
                  className={fieldClass}
                />
              </label>
              {jabatanField}
            </div>

            <label className="block space-y-1.5 text-xs font-medium text-slate-600">
              Deskripsi{" "}
              <span className="font-normal text-slate-500">(opsional)</span>
              <textarea
                maxLength={500}
                rows={12}
                value={form.description}
                onChange={(event) =>
                  patchForm({ description: event.target.value })
                }
                className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-xs font-normal text-slate-800 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              />
            </label>

            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <label className="space-y-1.5 text-xs font-medium text-slate-600 ">
                  Tipe Template
                  <RequiredMark />
                  <select
                    value={form.pattern}
                    disabled={saving}
                    onChange={(event) =>
                      changePattern(event.target.value as TemplatePattern)
                    }
                    className={fieldClass}
                  >
                    {PATTERN_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {PATTERN_LABEL[option.value]}
                      </option>
                    ))}
                  </select>
                  {patternHint && (
                    <span className="block text-micro font-normal text-slate-500">
                      {patternHint}
                    </span>
                  )}
                </label>
              </div>

              <div className="sm:col-span-6">
                <ValidityPicker
                  form={form}
                  onChange={patchForm}
                  disabled={saving}
                />
              </div>
            </div>

            {rangeAlert}

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-slate-600">
                Tipe Jadwal
                <RequiredMark />
              </legend>
              {/* <div className="grid grid-cols-1 gap-2"> */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {MODE_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={`cursor-pointer rounded-xl border p-3 transition ${
                      form.mode === option.value
                        ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <input
                        type="radio"
                        name="mode"
                        value={option.value}
                        checked={form.mode === option.value}
                        disabled={saving}
                        onChange={() => changeMode(option.value)}
                        className="size-4 accent-brand-600"
                      />
                      {option.label}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      {option.hint}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}

        {current.id === "schedule" && (
          <>
            {rangeAlert}
            {renderScheduleEditor(
              form.days,
              form.dates,
              (days) => patchForm({ days }),
              (dates) => patchForm({ dates }),
              "regular",
            )}
          </>
        )}

        {current.id === "groups" && (
          <>
            {rangeAlert}
            <GroupStep
              groups={form.groups}
              pattern={form.pattern}
              range={range ?? { start: "0000-01-01", end: "9999-12-31" }}
              employees={employees}
              loading={needEmployees && !employeesLoaded}
              error={employeesError}
              notice={notice}
              onChange={(groups) => patchForm({ groups })}
              disabled={saving}
              renderSchedule={groupSchedule}
            />
          </>
        )}

        {current.id === "review" &&
          (range ? (
            <ReviewStep
              form={form}
              range={range}
              units={unitsOf(form)}
              jabatanName={jabatanName}
              issues={reviewIssues}
              checking={checking}
              onGoToStep={go}
            />
          ) : (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
            >
              <span>{rangeError ?? "Masa berlaku jadwal belum lengkap."}</span>
              <button
                type="button"
                onClick={() => go(0)}
                className="shrink-0 font-semibold underline underline-offset-2"
              >
                Perbaiki
              </button>
            </div>
          ))}
      </div>

      {stepError && (
        <div
          role="alert"
          className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          {stepError}
        </div>
      )}

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <Button
          type="button"
          className="!text-sm"
          variant="secondary"
          onClick={onCancel}
          disabled={saving}
        >
          Batal
        </Button>
        <div className="flex gap-2">
          {safeStep > 0 && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => go(safeStep - 1)}
              disabled={saving}
            >
              <ArrowLeft size={15} />
              Kembali
            </Button>
          )}
          {isLast ? (
            <Button
              type="submit"
              className="!text-sm"
              loading={saving}
              disabled={hasBlocking || checking}
            >
              <Save size={15} />
              {editing ? "Simpan" : "Buat"}
            </Button>
          ) : (
            <Button type="submit" className="!text-sm" disabled={saving}>
              Lanjut
              <ArrowRight size={12} />
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
