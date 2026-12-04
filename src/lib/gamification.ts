import "server-only";
import { db } from "@/lib/db";
import { XP } from "@/lib/constants";

/** Award XP and log the event. Returns the user's new total XP. */
export async function awardXp(userId: string, amount: number, reason: string) {
  const [user] = await Promise.all([
    db.user.update({ where: { id: userId }, data: { xp: { increment: amount } } }),
    db.xpEvent.create({ data: { userId, amount, reason } }),
  ]);
  return user.xp;
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Update the daily-activity streak; award streak XP/badge. Call on login. */
export async function touchStreak(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { lastActiveOn: true, streak: true },
  });
  if (!user) return;
  const now = new Date();
  let streak = user.streak || 0;

  if (!user.lastActiveOn) {
    streak = 1;
  } else {
    const diff = Math.round((startOfDay(now) - startOfDay(user.lastActiveOn)) / 86_400_000);
    if (diff === 0) {
      // already counted today
    } else if (diff === 1) {
      streak += 1;
      await awardXp(userId, XP.DAILY_STREAK, "Daily streak");
    } else {
      streak = 1;
    }
  }

  await db.user.update({ where: { id: userId }, data: { streak, lastActiveOn: now } });
  if (streak >= 7) await awardBadge(userId, "streak-7");
}

/** Award a badge by key (idempotent). Returns true if newly awarded. */
export async function awardBadge(userId: string, key: string) {
  const badge = await db.badge.findUnique({ where: { key } });
  if (!badge) return false;
  const existing = await db.userBadge.findUnique({
    where: { userId_badgeId: { userId, badgeId: badge.id } },
  });
  if (existing) return false;
  await db.userBadge.create({ data: { userId, badgeId: badge.id } });
  return true;
}

/** Issue a course-completion certificate (idempotent) + finisher reward. */
export async function issueCertificate(userId: string, courseId: string) {
  const existing = await db.certificate.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
  if (existing) return existing;
  const serial = `LUM-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
  const cert = await db.certificate.create({ data: { userId, courseId, serial } });
  await awardXp(userId, XP.COURSE_COMPLETE, "Completed a course");
  await awardBadge(userId, "finisher");
  return cert;
}
