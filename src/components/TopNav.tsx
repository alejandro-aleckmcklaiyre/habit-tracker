"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, SignOut } from "./icons";

interface NavTab {
  label: string;
  href: string;
  isActive: (pathname: string) => boolean;
}

const TABS: NavTab[] = [
  {
    label: "Home",
    href: "/dashboard",
    // Exact match only, so it doesn't stay highlighted on /dashboard/habits etc.
    isActive: (pathname) => pathname === "/dashboard",
  },
  {
    label: "Habits",
    href: "/dashboard/habits",
    isActive: (pathname) => pathname.startsWith("/dashboard/habits"),
  },
  {
    label: "Stats",
    href: "/dashboard/stats",
    isActive: (pathname) => pathname.startsWith("/dashboard/stats"),
  },
];

/**
 * Shared top navigation for the authenticated app section. Renders the
 * wordmark, Home/Habits/Stats tabs (active tab underlined in accent
 * amber), and the log out button.
 */
export function TopNav() {
  const pathname = usePathname();

  return (
    <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
      <div className="flex items-center gap-6">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-sm font-semibold tracking-tight"
        >
          <Flame weight="fill" size={18} className="text-accent" />
          Streakful
        </Link>

        <nav className="flex items-center gap-5">
          {TABS.map((tab) => {
            const active = tab.isActive(pathname);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "border-b-2 border-accent pb-4 pt-4 text-sm font-medium text-accent"
                    : "border-b-2 border-transparent pb-4 pt-4 text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-800 dark:hover:text-zinc-300"
                }
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <form action="/logout" method="post">
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-900/15 px-4 py-2 text-sm font-medium transition-colors hover:bg-zinc-900/5 dark:border-white/15 dark:hover:bg-white/5"
        >
          <SignOut size={16} />
          Log out
        </button>
      </form>
    </header>
  );
}
