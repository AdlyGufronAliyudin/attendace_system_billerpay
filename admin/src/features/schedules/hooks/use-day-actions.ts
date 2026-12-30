"use client";

import { useState } from "react";
import type { AssignmentPrefill } from "@/features/shift-templates/components/assignment-form-modal";
import type { OvertimePrefill } from "@/features/overtime/components/overtime-form-modal";
import type { LeavePrefill } from "@/features/leave-requests/components/admin-leave-modal";
import type { DayTarget } from "@/features/schedules/components/day-action-modal";
import type { DayEntry, EmployeeLite } from "@/features/schedules/types";

/** Alur klik tanggal: menu aksi, lalu form shift, lembur, izin, atau tukar shift. */
export function useDayActions() {
  const [dayTarget, setDayTarget] = useState<DayTarget | null>(null);
  const [dayMenuOpen, setDayMenuOpen] = useState(false);
  const [shiftPrefill, setShiftPrefill] = useState<AssignmentPrefill | null>(null);
  const [shiftFormOpen, setShiftFormOpen] = useState(false);
  const [overtimePrefill, setOvertimePrefill] = useState<OvertimePrefill | null>(null);
  const [overtimeFormOpen, setOvertimeFormOpen] = useState(false);

  const [leavePrefill, setLeavePrefill] = useState<LeavePrefill | null>(null);
  const [leaveFormOpen, setLeaveFormOpen] = useState(false);
  const [swapPrefill, setSwapPrefill] = useState<LeavePrefill | null>(null);
  const [swapFormOpen, setSwapFormOpen] = useState(false);

  function openLeaveForDay() {
    if (!dayTarget) return;
    setLeavePrefill({ user: dayTarget.user, date: dayTarget.date });
    setDayMenuOpen(false);
    setLeaveFormOpen(true);
  }

  function openSwapForDay() {
    if (!dayTarget) return;
    setSwapPrefill({ user: dayTarget.user, date: dayTarget.date });
    setDayMenuOpen(false);
    setSwapFormOpen(true);
  }

  function openDay(user: EmployeeLite, entry: DayEntry) {
    setDayTarget({ user, date: entry.date, entry });
    setDayMenuOpen(true);
  }

  function openEditShift() {
    if (!dayTarget) return;
    const { user, entry } = dayTarget;
    setShiftPrefill({ user, date: entry.date, isDayOff: entry.isDayOff, note: entry.note, shifts: entry.shifts });
    setDayMenuOpen(false);
    setShiftFormOpen(true);
  }

  function openOvertimeForDay() {
    if (!dayTarget) return;
    setOvertimePrefill({ user: dayTarget.user, date: dayTarget.date });
    setDayMenuOpen(false);
    setOvertimeFormOpen(true);
  }

  return {
    dayTarget, dayMenuOpen, setDayMenuOpen, shiftPrefill, setShiftPrefill, shiftFormOpen, setShiftFormOpen,
    overtimePrefill, setOvertimePrefill, overtimeFormOpen, setOvertimeFormOpen, openDay, openEditShift, openOvertimeForDay,
    leavePrefill, setLeavePrefill, leaveFormOpen, setLeaveFormOpen, swapPrefill, setSwapPrefill, swapFormOpen, setSwapFormOpen, openLeaveForDay, openSwapForDay,
  };
}
