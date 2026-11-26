"use client";

import { useParams } from "next/navigation";
import { EmployeeForm } from "@/components/employees/employee-form";
import { EmployeeState } from "@/components/employees/employee-state";
import { useEmployee } from "@/components/employees/use-employee";

export default function EditEmployeePage() {
  const params = useParams<{ id: string }>();
  const { employee, loading, error } = useEmployee(Number(params.id));

  if (!employee) return <EmployeeState loading={loading} error={error} />;
  return <EmployeeForm employee={employee} />;
}
