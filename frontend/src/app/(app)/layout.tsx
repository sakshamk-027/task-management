"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import clsx from "clsx";
import { useAuth } from "@/lib/auth-context";
import {
  CurrentProjectProvider,
  useCurrentProject,
} from "@/lib/current-project-context";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <CurrentProjectProvider>
      <AppShell>{children}</AppShell>
    </CurrentProjectProvider>
  );
}

function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { current } = useCurrentProject();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-ink-dim text-sm">
        Loading…
      </div>
    );
  }

  const navItems = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/projects", label: "Projects" },
  ];

  const isAdmin = current?.role === "admin";

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 border-r border-line bg-bg-elev px-4 py-6 flex flex-col">
        <div className="mb-8">
          <Link href="/dashboard" className="text-lg font-semibold tracking-tight">
            Stride
          </Link>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "block rounded-md px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-bg-card text-ink"
                    : "text-ink-dim hover:bg-bg-card hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {current && (
          <div className="border-t border-line pt-4 mt-4">
            <div className="px-3 mb-1 text-[10px] uppercase tracking-wide text-ink-mute">
              Current project
            </div>
            <div className="px-3 flex items-center justify-between gap-2">
              <span className="text-sm truncate" title={current.name}>
                {current.name}
              </span>
              <span
                className={clsx(
                  "shrink-0 text-[10px] uppercase tracking-wide rounded px-1.5 py-0.5 border",
                  isAdmin
                    ? "border-accent/50 text-accent bg-accent/10"
                    : "border-line text-ink-dim",
                )}
              >
                {isAdmin ? "Admin" : "Member"}
              </span>
            </div>
            <div className="px-3 mt-1 text-[11px] text-ink-mute">
              {isAdmin
                ? "You can manage tasks, members & settings."
                : "You can update status of tasks assigned to you."}
            </div>
          </div>
        )}

        <div className="border-t border-line pt-4 mt-4">
          <div className="px-3 mb-2">
            <div className="text-sm text-ink truncate">{user.full_name}</div>
            <div className="text-xs text-ink-mute truncate">{user.email}</div>
          </div>
          <button
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            className="btn-ghost w-full justify-start"
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 min-w-0 overflow-x-hidden">{children}</main>
    </div>
  );
}
