import type { Metadata } from "next";
import Link from "next/link";
import { Bell, ClipboardCheck, CheckCircle2, AlertTriangle, type LucideIcon } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/utils";
import { markAllReadAction } from "./actions";

export const metadata: Metadata = { title: "Notifications" };

const ICON: Record<string, LucideIcon> = {
  COURSE_SUBMITTED: ClipboardCheck,
  COURSE_APPROVED: CheckCircle2,
  COURSE_REJECTED: AlertTriangle,
};
const ICON_TONE: Record<string, string> = {
  COURSE_SUBMITTED: "text-primary",
  COURSE_APPROVED: "text-success",
  COURSE_REJECTED: "text-danger",
};

export default async function NotificationsPage() {
  const user = await requireUser();
  const items = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const hasUnread = items.some((n) => !n.read);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <PageHeader title="Notifications" description="Updates on your courses and activity." />
        {hasUnread && (
          <form action={markAllReadAction}>
            <Button type="submit" size="sm" variant="outline">Mark all as read</Button>
          </form>
        )}
      </div>

      <div className="mt-4 space-y-2">
        {items.length === 0 && (
          <Card className="flex flex-col items-center gap-2 p-10 text-center">
            <Bell className="size-7 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">You&apos;re all caught up — no notifications yet.</p>
          </Card>
        )}

        {items.map((n) => {
          const Icon = ICON[n.type] ?? Bell;
          const inner = (
            <Card className={`flex items-start gap-3 p-4 transition ${!n.read ? "border-primary/30 bg-primary/5" : ""} ${n.linkUrl ? "hover:border-primary/40" : ""}`}>
              <span className={`mt-0.5 ${ICON_TONE[n.type] ?? "text-muted-foreground"}`}>
                <Icon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{n.title}</span>
                  {!n.read && <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="unread" />}
                </div>
                {n.body && <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>}
                <p className="mt-1 text-xs text-muted-foreground">{timeAgo(n.createdAt)}</p>
              </div>
            </Card>
          );
          return n.linkUrl ? (
            <Link key={n.id} href={n.linkUrl} className="block">{inner}</Link>
          ) : (
            <div key={n.id}>{inner}</div>
          );
        })}
      </div>
    </div>
  );
}
