import Link from "next/link";
import { Bell, Flame, LogOut, Zap } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { levelFromXp, type Role } from "@/lib/constants";
import { logoutAction } from "@/app/(auth)/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNav } from "./mobile-nav";

const ROLE_LABEL: Record<Role, string> = {
  STUDENT: "Student",
  INSTRUCTOR: "Instructor",
  ADMIN: "Admin",
};

export function Topbar({
  name,
  role,
  xp,
  streak,
  avatarUrl,
  unread = 0,
  showStats = true,
}: {
  name: string;
  role: Role;
  xp: number;
  streak: number;
  avatarUrl?: string | null;
  unread?: number;
  showStats?: boolean;
}) {
  const { level } = levelFromXp(xp);
  return (
    <header className="sticky top-0 z-30 border-b border-border glass">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <MobileNav role={role} />

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {role === "STUDENT" && showStats && (
            <>
              <Badge tone="warning" className="hidden sm:inline-flex">
                <Flame className="size-3.5" /> {streak} day streak
              </Badge>
              <Badge tone="primary" className="hidden sm:inline-flex">
                <Zap className="size-3.5" /> Lv {level} · {xp} XP
              </Badge>
            </>
          )}

          <Link
            href="/notifications"
            className="relative grid size-9 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
            title="Notifications"
            aria-label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}
          >
            <Bell className="size-[18px]" />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-4 text-white">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>

          <div className="flex items-center gap-2.5">
            <Avatar name={name} src={avatarUrl} size={36} />
            <div className="hidden leading-tight sm:block">
              <div className="text-sm font-semibold">{name}</div>
              <div className="text-xs text-muted-foreground">{ROLE_LABEL[role]}</div>
            </div>
          </div>

          <ThemeToggle />

          <form action={logoutAction}>
            <button
              type="submit"
              className="grid size-9 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
              title="Sign out"
            >
              <LogOut className="size-[18px]" />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
