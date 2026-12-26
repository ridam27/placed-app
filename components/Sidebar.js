"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Sparkles,
  Bell,
  Menu,
  X,
} from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/applications", label: "Applications", icon: Briefcase },
  { href: "/resumes", label: "Resume Library", icon: FileText },
  { href: "/extract", label: "AI Extract", icon: Sparkles },
  { href: "/reminders", label: "Reminders", icon: Bell },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#26221e] bg-[#141210] px-4 py-3 text-[#f5f3ee] md:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-[#26221e] font-display text-sm font-bold text-[#f5f3ee] ring-1 ring-white/10">
            P
            <span className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-[#141210]" />
          </span>
          <span className="font-display text-sm font-semibold tracking-tight">
            Placed
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label="Toggle navigation menu"
          className="rounded-lg p-1.5 text-[#c7c0b4] transition-colors hover:bg-white/10 hover:text-white"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#141210]/55 backdrop-blur-[2px] md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Obsidian Sidebar Rail */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-[#26221e] bg-[#141210] text-[#edeae2] transition-transform duration-200 ease-out md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-[72px] items-center justify-between border-b border-white/[0.08] px-5">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="group flex items-center gap-3"
          >
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#24201b] font-display text-base font-bold text-[#f7f5f0] ring-1 ring-white/12 transition-transform duration-200 group-hover:scale-105">
              P
              <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-[#141210]" />
            </span>
            <div className="leading-tight">
              <div className="font-display text-[15px] font-semibold tracking-tight text-[#faf8f4]">
                Placed
              </div>
              <div className="text-[11px] font-normal tracking-wide text-[#9a9285]">
                Campus Tracker
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1 text-[#9a9285] transition-colors hover:bg-white/10 hover:text-white md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <div className="mb-2 px-3 text-[10px] font-medium uppercase tracking-[0.14em] text-[#787166]">
            Workspace
          </div>
          <nav className="space-y-1">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all duration-150 ${
                    active
                      ? "bg-[#24201b] text-[#faf8f4] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      : "text-[#a69f92] hover:bg-white/[0.05] hover:text-[#f5f3ee]"
                  }`}
                >
                  {active && (
                    <span className="absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-amber-500" />
                  )}
                  <Icon
                    className={`h-[17px] w-[17px] shrink-0 transition-colors ${
                      active
                        ? "text-amber-400"
                        : "text-[#7c756a] group-hover:text-[#d5cec2]"
                    }`}
                  />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer */}
        <div className="border-t border-white/[0.08] p-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] px-3 py-2.5 ring-1 ring-white/[0.06]">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-xs font-medium text-[#e7e2d7]">
                Personal Workspace
              </div>
              <div className="truncate text-[10px] text-[#8d8578]">
                BTech Placement Cycle
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
