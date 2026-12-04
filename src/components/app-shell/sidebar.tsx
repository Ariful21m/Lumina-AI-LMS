"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  MessagesSquare,
  Route,
  Trophy,
  Award,
  BarChart3,
  ShieldCheck,
  User,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/brand";
import { cn } from "@/lib/utils";
import { navForRole } from "./nav-config";
import type { Role } from "@/lib/constants";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  BookOpen,
  MessagesSquare,
  Route,
  Trophy,
  Award,
  BarChart3,
  ShieldCheck,
  User,
};

export function Sidebar({ role, live }: { role: Role; live: boolean }) {
  const pathname = usePathname();
  const items = navForRole(role);

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-sidebar px-4 py-5 text-sidebar-foreground lg:flex">
      <div className="px-2">
        <Logo href="/dashboard" className="[&_span:last-child]:text-white" />
      </div>

      <nav className="mt-8 flex flex-1 flex-col gap-1">
        {items.map((item) => {
          const Icon = ICONS[item.icon] ?? User;
          const active =
            pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active
                  ? "bg-sidebar-active text-white"
                  : "text-sidebar-muted hover:bg-sidebar-active/60 hover:text-white",
              )}
            >
              <Icon className={cn("size-[18px] transition", active ? "text-primary" : "")} />
              {item.label}
              {active && <span className="ml-auto size-1.5 rounded-full bg-primary" />}
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 rounded-xl bg-sidebar-active/50 p-3">
        <div className="flex items-center gap-2 text-xs font-medium">
          <span className={cn("grid size-7 place-items-center rounded-lg", live ? "bg-success/20 text-success" : "bg-white/10 text-sidebar-muted")}>
            <Sparkles className="size-3.5" />
          </span>
          <div className="leading-tight">
            <div className="text-white">{live ? "Gemini AI live" : "Mock AI"}</div>
            <div className="text-sidebar-muted">{live ? "Real responses" : "Offline mode"}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
