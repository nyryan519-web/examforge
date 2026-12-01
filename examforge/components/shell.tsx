"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PanelLeft, Moon, Sun, Hammer } from "lucide-react";
import { NAV, BUILT } from "@/lib/nav";

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(true);
  const toggleTheme = () => {
    const dark = document.documentElement.classList.toggle("dark");
    try { localStorage.theme = dark ? "dark" : "light"; } catch {}
  };
  return (
    <div className="flex min-h-screen">
      <aside className={`sticky top-0 h-screen shrink-0 border-r border-line bg-surface transition-all ${open ? "w-56" : "w-14"}`}>
        <div className="flex h-14 items-center gap-2 px-4 font-semibold">
          <Hammer size={18} className="shrink-0 text-accent" />{open && <span>ExamForge AI</span>}
        </div>
        <nav className="space-y-0.5 px-2">
          {NAV.map(({ slug, label, icon: Icon }) => {
            const href = "/" + slug, active = path === href;
            return (
              <Link key={slug} href={href} title={label}
                className={`flex items-center gap-3 rounded-md px-2.5 py-2 text-sm ${active ? "bg-accent/10 font-medium text-accent" : "text-muted hover:bg-line/50 hover:text-fg"}`}>
                <Icon size={16} className="shrink-0" />{open && <span className="truncate">{label}</span>}{open && !BUILT.has(slug) && <span className="ml-auto text-[10px] uppercase tracking-wide text-muted">Soon</span>}
              </Link>);
          })}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex h-14 items-center justify-between border-b border-line px-4">
          <button className="btn" onClick={() => setOpen(!open)} aria-label="Toggle sidebar"><PanelLeft size={16} /></button>
          <button className="btn" onClick={toggleTheme} aria-label="Toggle theme">
            <Sun size={16} className="hidden dark:block" /><Moon size={16} className="dark:hidden" />
          </button>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
