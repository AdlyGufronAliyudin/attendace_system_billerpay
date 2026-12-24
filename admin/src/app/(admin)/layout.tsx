import { cookies } from "next/headers";
import { AdminShell } from "@/shared/components/layout/admin-shell";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const initialCollapsed = cookieStore.get("billerpay_sidebar_collapsed")?.value === "true";

  return (
    <AdminShell initialCollapsed={initialCollapsed}>
      {children}
    </AdminShell>
  );
}
