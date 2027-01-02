"use client";

import Image from "next/image";
import { LogOut, X, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { SidebarNavigation } from "@/shared/components/layout/sidebar-navigation";
import type { AuthUser } from "@/shared/lib/auth";

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  user: AuthUser;
  onCloseMobile: () => void;
  onToggleSidebar: () => void;
  onLogout: () => void;
  loggingOut: boolean;
}

export function Sidebar({ collapsed, mobileOpen, user, onCloseMobile, onToggleSidebar, onLogout, loggingOut }: SidebarProps) {
  const renderContent = (isCollapsed: boolean, isMobile: boolean) => (
    <div className="flex h-full min-h-0 flex-col bg-slate-100">
      <div className={`flex h-16 shrink-0 items-center border-b border-slate-100 px-4 ${isCollapsed ? "justify-center" : "justify-between"}`}>
        {isCollapsed ? (
          <button type="button" onClick={onToggleSidebar} className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:inline-flex" aria-label={isCollapsed ? "Perluas sidebar" : "Perkecil sidebar"} title={isCollapsed ? "Perluas sidebar" : "Perkecil sidebar"}>
                {isCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
        ) : (
          <>
            <Image draggable={false} src="/logo/logo.webp" alt="Billerpay" width={132} height={44} priority className="h-auto w-32 object-contain" />

            {!isMobile && (
              <button type="button" onClick={onToggleSidebar} className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:inline-flex" aria-label={isCollapsed ? "Perluas sidebar" : "Perkecil sidebar"} title={isCollapsed ? "Perluas sidebar" : "Perkecil sidebar"}>
                {isCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
              </button>
            )}
          </>
        )}
        {isMobile && <button type="button" onClick={onCloseMobile} className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 lg:hidden" aria-label="Tutup navigasi"><X size={19} /></button>}
      </div>

      <SidebarNavigation collapsed={isCollapsed} onNavigate={onCloseMobile} />

      <div className="shrink-0 border-t border-slate-200 p-3">
        {!isCollapsed && (
          <div className="mb-3 flex items-center gap-2 px-1">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">{user.nama.slice(0, 1).toUpperCase()}</div>
            <div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-700">{user.nama}</p><p className="truncate text-micro text-slate-500">{user.role}</p></div>
          </div>
        )}
        <button type="button" onClick={onLogout} disabled={loggingOut} title={isCollapsed ? "Logout" : undefined} className={`flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-60 ${isCollapsed ? "px-0" : ""}`}>
          <LogOut size={17} />{!isCollapsed && (loggingOut ? "Logging out..." : "Logout")}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className={`hidden h-full min-h-0 shrink-0 overflow-hidden  transition-[width] duration-200 ease-in-out lg:block ${collapsed ? "w-[72px]" : "w-[280px]"}`}>
        {renderContent(collapsed, false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
          <button type="button" aria-label="Tutup navigasi" onClick={onCloseMobile} className="absolute inset-0 bg-slate-950/40" />
          <aside className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col border-r border-slate-200 shadow-xl">
            {renderContent(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
