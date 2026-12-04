import type { Metadata } from "next";
import {
  Flame,
  Zap,
  Trophy,
  Award,
  Footprints,
  Target,
  Sparkles,
  Lock,
  BookOpen,
  BadgeCheck,
  FileQuestion,
  MessagesSquare,
  Gamepad2,
  type LucideIcon,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { levelFromXp, type Role } from "@/lib/constants";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress, Ring } from "@/components/ui/progress";
import { Avatar } from "@/components/ui/avatar";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/utils";
import { updateProfileAction, toggleGamificationAction } from "./actions";

export const metadata: Metadata = { title: "Profile" };

const BADGE_ICON: Record<string, LucideIcon> = {
  footprints: Footprints,
  target: Target,
  flame: Flame,
  sparkles: Sparkles,
  trophy: Trophy,
  award: Award,
  book: BookOpen,
  "badge-check": BadgeCheck,
  "file-question": FileQuestion,
  messages: MessagesSquare,
};

const ROLE_LABEL: Record<Role, string> = { STUDENT: "Student", INSTRUCTOR: "Instructor", ADMIN: "Admin" };

export default async function ProfilePage() {
  const user = await requireUser();
  const role = user.role as Role;

  const [allBadges, earned, xpEvents] = await Promise.all([
    db.badge.findMany(),
    db.userBadge.findMany({ where: { userId: user.id }, include: { badge: true } }),
    db.xpEvent.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const earnedIds = new Set(earned.map((e) => e.badgeId));
  const { level, into, needed } = levelFromXp(user.xp);

  const showGamification = user.gamification;
  // Students see student badges; instructors/admins see teacher badges.
  const audience = role === "STUDENT" ? ["STUDENT", "ALL"] : ["INSTRUCTOR", "ALL"];
  const visibleBadges = allBadges.filter((b) => audience.includes(b.audience));
  const earnedVisible = visibleBadges.filter((b) => earnedIds.has(b.id)).length;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Your profile" description="Track your level, streak, and achievements." />

      {/* Hero */}
      <Card className="overflow-hidden">
        <div className="relative h-20 brand-gradient">
          <div className="absolute inset-0 opacity-25 [background:radial-gradient(16rem_16rem_at_80%_-40%,white,transparent_60%)]" />
        </div>
        <div className="px-6 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="relative z-10 -mt-10 mb-3 inline-block rounded-full ring-4 ring-card">
                <Avatar name={user.name} src={user.avatarUrl} size={80} />
              </div>
              <h2 className="text-xl font-bold">{user.name}</h2>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <div><Badge tone="primary" className="mt-1">{ROLE_LABEL[role]}</Badge></div>
            </div>
            {role === "STUDENT" && showGamification && (
              <div className="flex items-center gap-5 pb-1">
                <div className="flex items-center gap-2">
                  <Flame className="size-5 text-warning" />
                  <div className="leading-tight">
                    <div className="font-bold">{user.streak}</div>
                    <div className="text-xs text-muted-foreground">day streak</div>
                  </div>
                </div>
                <Ring value={Math.round((into / needed) * 100)} size={72} stroke={7}>
                  <div className="text-center">
                    <div className="text-sm font-bold">{level}</div>
                    <div className="text-[9px] uppercase text-muted-foreground">lvl</div>
                  </div>
                </Ring>
              </div>
            )}
          </div>

          {role === "STUDENT" && showGamification && (
            <div className="mt-5">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 font-medium"><Zap className="size-4 text-primary" /> {user.xp} XP</span>
                <span className="text-muted-foreground">{needed - into} XP to level {level + 1}</span>
              </div>
              <Progress value={Math.round((into / needed) * 100)} />
            </div>
          )}
          {user.bio && <p className="mt-4 text-sm text-muted-foreground">{user.bio}</p>}
        </div>
      </Card>

      {showGamification && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          {/* Badges */}
          <Card className="p-6">
            <h3 className="flex items-center gap-2 font-semibold"><Trophy className="size-4 text-primary" /> Badges</h3>
            <p className="text-sm text-muted-foreground">
              {earnedVisible} of {visibleBadges.length} unlocked
              {role !== "STUDENT" && " · instructor badges"}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {visibleBadges.map((b) => {
                const has = earnedIds.has(b.id);
                const Icon = BADGE_ICON[b.icon] ?? Award;
                return (
                  <div key={b.id} className={`rounded-xl border p-3 text-center ${has ? "border-primary/30 bg-primary/5" : "border-border opacity-60"}`}>
                    <div className={`mx-auto grid size-11 place-items-center rounded-full ${has ? "brand-gradient text-white" : "bg-muted text-muted-foreground"}`}>
                      {has ? <Icon className="size-5" /> : <Lock className="size-4" />}
                    </div>
                    <div className="mt-2 text-sm font-medium">{b.name}</div>
                    <div className="text-xs text-muted-foreground">{b.description}</div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Recent activity */}
          <Card className="p-6">
            <h3 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-primary" /> Recent activity</h3>
            <ul className="mt-3 space-y-2">
              {xpEvents.length === 0 && <li className="text-sm text-muted-foreground">No activity yet.</li>}
              {xpEvents.map((e) => (
                <li key={e.id} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{e.reason}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-medium text-success">+{e.amount}</span>
                    <span className="text-xs text-muted-foreground">{timeAgo(e.createdAt)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Edit profile */}
        <Card className="p-6">
          <h3 className="font-semibold">Edit profile</h3>
          <form action={updateProfileAction} className="mt-3 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={user.name} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="avatarUrl">Avatar URL <span className="text-muted-foreground">(optional)</span></Label>
              <Input id="avatarUrl" name="avatarUrl" defaultValue={user.avatarUrl ?? ""} placeholder="https://…" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bio">Bio</Label>
              <Textarea id="bio" name="bio" defaultValue={user.bio ?? ""} className="min-h-16" placeholder="A short bio" />
            </div>
            <Button type="submit" size="sm" className="self-start">Save</Button>
          </form>
        </Card>

        {/* Preferences */}
        <Card className="p-6">
          <h3 className="flex items-center gap-2 font-semibold"><Gamepad2 className="size-4 text-primary" /> Preferences</h3>
          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium">
                Gamification <Badge tone={showGamification ? "success" : "neutral"}>{showGamification ? "On" : "Off"}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Show XP, levels, streaks and badges across Lumina. Turn it off for a focused, distraction-free experience.
              </p>
            </div>
            <form action={toggleGamificationAction}>
              <Button type="submit" size="sm" variant={showGamification ? "outline" : "primary"}>
                {showGamification ? "Turn off" : "Turn on"}
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
