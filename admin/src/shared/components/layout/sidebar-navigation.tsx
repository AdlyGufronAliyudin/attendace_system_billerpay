"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { navigationGroups } from "@/shared/config/navigation";

export function SidebarNavigation({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    "Data Master": true,
    Laporan: true,
    "Jadwal & Shift": true,
  });

  return (
    <nav aria-label="Navigasi utama" className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
      <div className="space-y-3">
        {navigationGroups.map((group, index) => {
          const key = group.label ?? `group-${index}`;
          const isOpen = openGroups[key] ?? true;
          return (
            <section key={key}>
              {group.label && !collapsed && (
                <button
                  type="button"
                  onClick={() => group.collapsible && setOpenGroups((current) => ({ ...current, [key]: !isOpen }))}
                  className="mb-1 flex min-h-8 w-full items-center justify-between px-2 text-left text-xs font-medium text-slate-400 hover:text-slate-600"
                  aria-expanded={group.collapsible ? isOpen : undefined}
                >
                  <span className="text-sm">{group.label}</span>
                  {group.collapsible && (isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />)}
                </button>
              )}
              {(!group.label || collapsed || isOpen) && (
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={`group flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${collapsed ? "justify-center px-0" : ""} ${active ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
                      >
                        <Icon size={19} strokeWidth={1.8} className={active ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    );
                  })}
                </div>
              )}
              {collapsed && index < navigationGroups.length - 1 && <div className="mx-2 my-2 border-t border-slate-200" />}
            </section>
          );
        })}
      </div>
    </nav>
  );
}
