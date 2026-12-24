"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/shared/components/layout/sidebar";
import { Header } from "@/shared/components/layout/header";
import { LoadingSpinner } from "@/shared/components/ui/loading-spinner";
import { Alert } from "@/shared/components/ui/alert";
import { getAccessToken, getMe, logout, connectAuthSocket } from "@/shared/lib/auth";
import type { AuthUser } from "@/shared/lib/auth";
import { useToast } from "@/shared/providers/toast-provider";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/employees": "Data Pegawai",
  "/attendance": "Kehadiran",
  "/reports": "Ringkasan",
  "/overtime": "Lembur",
  "/scores": "Leaderboard Pegawai",
  "/leave-history": "Riwayat Izin & Sakit",
  "/attendance-calendar": "Kalender Kehadiran",
  "/audit-logs": "Riwayat Aktivitas & Audit Logs",
  "/shift_schedule": "Penugasan Jadwal",
  "/schedule_overview": "Kalender Jadwal",
  "/schedule_assignment": "Penugasan",
  "/schedule_swap": "Tukar Jadwal",
  "/leave-requests": "Izin Pegawai",
};

export function AdminShell({ children, initialCollapsed }: { children: React.ReactNode; initialCollapsed: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  useEffect(() => {
    let active = true;
    let socket: ReturnType<typeof connectAuthSocket> = null;

    async function validateSession() {
      if (!getAccessToken()) {
        router.replace("/login");
        return;
      }

      try {
        const authenticatedUser = await getMe();
        if (!active) return;
        if (authenticatedUser.role === "PEGAWAI") {
          await logout();
          router.replace("/login?reason=forbidden");
          return;
        }
        setUser(authenticatedUser);
        socket = connectAuthSocket();
      } catch {
        if (!active) return;
        if (!getAccessToken()) {
          router.replace("/login");
          return;
        }
        setAuthError("Gagal memverifikasi sesi dengan server. Periksa koneksi API lalu coba lagi.");
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    void validateSession();
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [router]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const toggleSidebar = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      document.cookie = `billerpay_sidebar_collapsed=${next}; path=/; max-age=31536000; samesite=lax`;
      return next;
    });
  }, []);

  const handleLogout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      router.replace("/login");
    } catch {
      toast({ type: "error", title: "Logout gagal", description: "Tidak dapat menghubungi server. Coba kembali." });
      setLoggingOut(false);
    }
  }, [loggingOut, router, toast]);

  const title = useMemo(() => pageTitles[pathname] ?? (pathname.startsWith("/schedule_overview/") ? "Detail Jadwal Pegawai" : pathname.startsWith("/employees/") ? "Data Pegawai" : "Admin Dashboard"), [pathname]);

  if (authLoading) return <LoadingSpinner label="Memeriksa sesi pengguna..." fullScreen />;
  if (!user) return <div className="flex min-h-dvh items-center justify-center p-6">{authError && <Alert variant="error">{authError}</Alert>}</div>;

  return (
    <div className="admin-shell flex bg-white">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        user={user}
        onCloseMobile={() => setMobileOpen(false)}
        onToggleSidebar={toggleSidebar}
        onLogout={() => void handleLogout()}
        loggingOut={loggingOut}
      />
      <div className="admin-workspace flex min-w-0 flex-1 flex-col">
        <Header
          title={title}
          user={user}
          onOpenMobile={() => setMobileOpen(true)}
        />
        <main id="main-content" className="admin-main-scroll flex flex-1 flex-col overflow-hidden bg-white px-4 py-5 sm:px-6 lg:px-7">
          {children}
        </main>

        <footer className="flex h-12 shrink-0 items-center justify-between border-t border-slate-100 bg-white px-4 text-[11px] text-slate-400 sm:px-6 lg:px-7">
          <span>© {new Date().getFullYear()} Billerpay</span>
          <span>Attendance Management System</span>
        </footer>
      </div>
    </div>
  );
}
