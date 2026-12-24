type Props = { user: { nama: string; employeeCode: string; jabatan: { name: string } | null } };

export function EmployeeCell({ user }: Props) {
  return (
    <div>
      <p className="font-medium text-slate-700">{user.nama}</p>
      <p className="text-xs text-slate-500">{user.employeeCode}{user.jabatan ? ` · ${user.jabatan.name}` : ""}</p>
    </div>
  );
}
