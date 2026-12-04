import "server-only";
import { db } from "@/lib/db";

export type NotificationType =
  | "COURSE_SUBMITTED"
  | "COURSE_APPROVED"
  | "COURSE_REJECTED";

type NotifyInput = {
  type: NotificationType;
  title: string;
  body?: string;
  linkUrl?: string;
};

/** Create a notification for a single user. */
export async function notify(userId: string, input: NotifyInput) {
  return db.notification.create({
    data: {
      userId,
      type: input.type,
      title: input.title,
      body: input.body ?? "",
      linkUrl: input.linkUrl ?? null,
    },
  });
}

/** Notify every admin (e.g. a course was submitted for review). */
export async function notifyAdmins(input: NotifyInput) {
  const admins = await db.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  if (admins.length === 0) return;
  await db.notification.createMany({
    data: admins.map((a) => ({
      userId: a.id,
      type: input.type,
      title: input.title,
      body: input.body ?? "",
      linkUrl: input.linkUrl ?? null,
    })),
  });
}

/** Count unread notifications for the topbar bell. */
export function unreadCount(userId: string) {
  return db.notification.count({ where: { userId, read: false } });
}
