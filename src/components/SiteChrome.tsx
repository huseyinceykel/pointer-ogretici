"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";
import { AccountButton } from "./AccountButton";
import { SITE } from "@/lib/site";

const NAV = [
  { href: "/", label: "Modüller", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/atolye", label: "Atölye", icon: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" },
  { href: "/tekrar", label: "Tekrar", icon: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" },
  { href: "/yanilgilar", label: "Yanılgılar", icon: "M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" },
] as const;

function active(path: string, href: string) {
  return href === "/" ? path === "/" || path.startsWith("/modul") : path.startsWith(href);
}

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className="site-header sticky top-0 z-30 border-b border-border bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex min-h-11 min-w-11 items-center gap-2 font-semibold tracking-tight" aria-label={`${SITE.name} ana sayfa`}>
          <span aria-hidden="true" className="logo-mark grid h-8 w-8 place-items-center rounded-lg font-mono text-sm font-bold text-accent-ink">*p</span>
          <span className="hidden sm:inline">{SITE.name}</span>
        </Link>
        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Ana gezinme">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(path, n.href) ? "page" : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${active(path, n.href) ? "bg-accent-soft text-accent" : "text-muted hover:text-fg"}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <AccountButton />
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/95 backdrop-blur md:hidden" aria-label="Alt gezinme">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {NAV.map((n) => {
          const on = active(path, n.href);
          return (
            <li key={n.href}>
              <Link href={n.href} aria-current={on ? "page" : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${on ? "text-accent" : "text-muted"}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={n.icon} />
                </svg>
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
