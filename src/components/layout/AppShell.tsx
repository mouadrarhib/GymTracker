"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { IconDashboard, IconDumbbell, IconHistory, IconPrograms, IconUser } from "./icons";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: IconDashboard },
  { href: "/programs", label: "Programs", icon: IconPrograms },
  { href: "/exercises", label: "Exercises", icon: IconDumbbell },
  { href: "/history", label: "History", icon: IconHistory },
  { href: "/profile", label: "Profile", icon: IconUser },
];

const NO_SHELL_ROUTES = ["/", "/login", "/onboarding"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showNav = !NO_SHELL_ROUTES.includes(pathname);

  return (
    <div className="flex min-h-dvh flex-col">
      <main className={cn("flex-1", showNav && "pb-20")}>{children}</main>
      {showNav && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg-elevated/95 backdrop-blur supports-[backdrop-filter]:bg-bg-elevated/80">
          <ul className="mx-auto flex max-w-md items-stretch justify-between px-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href} className="flex-1">
                  <Link
                    href={href}
                    className={cn(
                      "flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold uppercase tracking-wide transition-colors",
                      active ? "text-accent" : "text-text-muted hover:text-text-secondary"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
