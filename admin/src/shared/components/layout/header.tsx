"use client";

import { useState } from "react";
import { Menu, ChevronDown, UserRound } from "lucide-react";
import type { AuthUser } from "@/shared/lib/auth";

interface HeaderProps {
  title: string;
  user: AuthUser;
  onOpenMobile: () => void;
}

export function Header({ title, user, onOpenMobile }: HeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  return (
    <header className="relative z-20 flex h-16 shrink-0 items-center justify-between bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={onOpenMobile} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Buka navigasi"><Menu size={20} /></button>
        <div className="min-w-0"><h1 className="truncate text-base font-semibold text-slate-800">{title}</h1></div>
      </div>

      <div className="relative ml-3">
        <button type="button" onClick={() => setProfileOpen((value) => !value)} aria-expanded={profileOpen} className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
          <span className="flex size-8 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-white">{user.nama.slice(0, 1).toUpperCase()}</span>
          <span className="hidden max-w-36 text-left sm:block"><span className="block truncate text-xs font-semibold text-slate-700">{user.nama}</span><span className="block text-[11px] text-slate-400">{user.role}</span></span>
          <ChevronDown size={15} className="hidden text-slate-400 sm:block" />
        </button>
        {profileOpen && (
          <>
            <button className="fixed inset-0 z-30 cursor-default" aria-label="Tutup menu profil" onClick={() => setProfileOpen(false)} />
            <div className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
              <div className="border-b border-slate-100 px-3 py-2"><p className="truncate text-sm font-semibold text-slate-800">{user.nama}</p><p className="truncate text-xs text-slate-500">@{user.username}</p></div>
              <div className="flex items-center gap-2 px-3 py-2 text-xs text-slate-500"><UserRound size={15} />{user.role}</div>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
