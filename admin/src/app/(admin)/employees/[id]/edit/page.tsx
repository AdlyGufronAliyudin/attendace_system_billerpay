"use client";

import { useParams, useRouter } from "next/navigation";
import { EmployeeForm } from "@/features/employees/components/employee-form";
import { EmployeeState } from "@/features/employees/components/employee-state";
import { useEmployee } from "@/features/employees/hooks/use-employee";

export default function EditEmployeePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { employee, loading, error } = useEmployee(Number(params.id));

  if (!employee) return <EmployeeState loading={loading} error={error} />;
  const backToDetail = () => router.push(`/employees/${employee.id}`);
  return <EmployeeForm employee={employee} onSaved={backToDetail} onCancel={backToDetail} onDirty={() => {}} onSavingChange={() => {}} />;
}
