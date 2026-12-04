import type { Metadata } from "next";
import { Trophy, Flame, Crown } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { levelFromXp } from "@/lib/constants";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Leaderboard" };

const MEDAL = ["text-amber-400", "text-zinc-400", "text-amber-700"];

export default async function LeaderboardPage() {
  const me = await requireUser();
  const students = await db.user.findMany({
    where: { role: "STUDENT" },
    orderBy: [{ xp: "desc" }, { createdAt: "asc" }],
    take: 50,
    select: { id: true, name: true, avatarUrl: true, xp: true, streak: true },
  });
  const myRank = students.findIndex((s) => s.id === me.id);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Leaderboard" description="Top learners by XP. Keep your streak alive to climb!" />

      {/* Podium top 3 */}
      {students.length >= 3 && (
        <div className="mb-6 grid grid-cols-3 items-end gap-3">
          {[students[1], students[0], students[2]].map((s, idx) => {
            const place = idx === 1 ? 0 : idx === 0 ? 1 : 2; // map to rank index
            const heights = ["h-24", "h-32", "h-20"];
            return (
              <div key={s.id} className="flex flex-col items-center">
                <Avatar name={s.name} src={s.avatarUrl} size={idx === 1 ? 56 : 44} className={idx === 1 ? "ring-2 ring-amber-400" : ""} />
                <div className="mt-1 line-clamp-1 max-w-full text-center text-xs font-medium">{s.name.split(" ")[0]}</div>
                <div className="text-xs text-muted-foreground">{s.xp} XP</div>
                <div className={cn("mt-1 flex w-full items-start justify-center rounded-t-xl pt-2 brand-gradient text-white", heights[idx])}>
                  <Crown className={cn("size-5", place === 0 ? "" : "opacity-80")} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Card className="overflow-hidden">
        <ul className="divide-y divide-border">
          {students.map((s, i) => {
            const { level } = levelFromXp(s.xp);
            const isMe = s.id === me.id;
            return (
              <li key={s.id} className={cn("flex items-center gap-3 px-4 py-3", isMe && "bg-primary/5")}>
                <span className={cn("w-6 text-center text-sm font-bold", i < 3 ? MEDAL[i] : "text-muted-foreground")}>
                  {i + 1}
                </span>
                <Avatar name={s.name} src={s.avatarUrl} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-medium">
                    {s.name}
                    {isMe && <Badge tone="primary">You</Badge>}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge tone="neutral">Lv {level}</Badge>
                    {s.streak > 0 && <span className="inline-flex items-center gap-1"><Flame className="size-3 text-warning" /> {s.streak}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 font-semibold">
                  <Trophy className="size-4 text-primary" /> {s.xp}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      {myRank === -1 && (
        <p className="mt-4 text-center text-sm text-muted-foreground">Earn XP by completing lessons and quizzes to join the leaderboard!</p>
      )}
    </div>
  );
}
