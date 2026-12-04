import { requireUser } from "@/lib/auth";
import { aiStatus } from "@/lib/ai";
import { unreadCount } from "@/lib/notifications";
import { Sidebar } from "@/components/app-shell/sidebar";
import { Topbar } from "@/components/app-shell/topbar";
import type { Role } from "@/lib/constants";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { live } = aiStatus();
  const role = user.role as Role;
  const unread = await unreadCount(user.id);

  return (
    <div className="flex min-h-dvh">
      <Sidebar role={role} live={live} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          name={user.name}
          role={role}
          xp={user.xp}
          streak={user.streak}
          avatarUrl={user.avatarUrl}
          unread={unread}
          showStats={user.gamification}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
