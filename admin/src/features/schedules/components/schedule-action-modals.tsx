"use client";

import { AssignmentFormModal } from "@/features/shift-templates/components/assignment-form-modal";
import { OvertimeFormModal } from "@/features/overtime/components/overtime-form-modal";
import { AdminLeaveModal } from "@/features/leave-requests/components/admin-leave-modal";
import { DayActionModal } from "@/features/schedules/components/day-action-modal";
import { SwapModal } from "@/features/schedules/components/swap-modal";
import type { useDayActions } from "@/features/schedules/hooks/use-day-actions";
import type { EmployeeLite } from "@/features/schedules/types";

/** Semua dialog aksi jadwal, dipakai Kalender Jadwal dan detail pegawai. */
export function ScheduleActionModals({ actions, fixedUser = null, onChanged }: { actions: ReturnType<typeof useDayActions>; fixedUser?: EmployeeLite | null; onChanged: () => void }) {
  return (
    <>
      <DayActionModal
        open={actions.dayMenuOpen}
        target={actions.dayTarget}
        onClose={() => actions.setDayMenuOpen(false)}
        onEditShift={actions.openEditShift}
        onAssignOvertime={actions.openOvertimeForDay}
        onAddLeave={actions.openLeaveForDay}
        onSwap={actions.openSwapForDay}
        onChanged={onChanged}
      />
      <AssignmentFormModal open={actions.shiftFormOpen} editing={null} prefill={actions.shiftPrefill} onClose={() => actions.setShiftFormOpen(false)} onSaved={() => { actions.setShiftFormOpen(false); onChanged(); }} />
      <OvertimeFormModal open={actions.overtimeFormOpen} prefill={actions.overtimePrefill} fixedUser={fixedUser} onClose={() => actions.setOvertimeFormOpen(false)} onSaved={() => { actions.setOvertimeFormOpen(false); onChanged(); }} />
      <AdminLeaveModal open={actions.leaveFormOpen} prefill={actions.leavePrefill} fixedUser={fixedUser} onClose={() => actions.setLeaveFormOpen(false)} onSaved={() => { actions.setLeaveFormOpen(false); onChanged(); }} />
      <SwapModal open={actions.swapFormOpen} prefill={actions.swapPrefill} onClose={() => actions.setSwapFormOpen(false)} onSaved={() => { actions.setSwapFormOpen(false); onChanged(); }} />
    </>
  );
}
