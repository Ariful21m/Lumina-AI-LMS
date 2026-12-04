import type { Metadata } from "next";
import Link from "next/link";
import { Users, TrendingUp, FileQuestion, AlertTriangle, BookOpen } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stat, EmptyState } from "@/components/ui/stat";
import { Progress } from "@/components/ui/progress";
import { Avatar } from "@/components/ui/avatar";
import { ScoreBarChart, ProgressDonut } from "@/components/charts";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const user = await requireRole("INSTRUCTOR", "ADMIN");
  const role = user.role as Role;
  const isAdmin = role === "ADMIN";

  const courses = await db.course.findMany({
    where: isAdmin ? {} : { instructorId: user.id },
    select: { id: true, title: true, slug: true },
  });
  const courseIds = courses.map((c) => c.id);

  if (courseIds.length === 0) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title="Analytics" description="Insight into student performance and engagement." />
        <EmptyState icon={<BookOpen className="size-6" />} title="No courses yet" description="Create a course to see analytics here." />
      </div>
    );
  }

  const [enrollments, quizzes] = await Promise.all([
    db.enrollment.findMany({
      where: { courseId: { in: courseIds } },
      include: { user: { select: { name: true, avatarUrl: true } }, course: { select: { title: true } } },
    }),
    db.quiz.findMany({
      where: { courseId: { in: courseIds } },
      include: { attempts: { where: { submittedAt: { not: null } }, select: { score: true, maxScore: true } } },
    }),
  ]);

  const uniqueStudents = new Set(enrollments.map((e) => e.userId)).size;
  const avgProgress = enrollments.length
    ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length)
    : 0;
  const allAttempts = quizzes.flatMap((q) => q.attempts);
  const avgScore = allAttempts.length
    ? Math.round((allAttempts.reduce((s, a) => s + (a.maxScore ? a.score / a.maxScore : 0), 0) / allAttempts.length) * 100)
    : 0;

  // Per-quiz average score
  const scoreData = quizzes
    .filter((q) => q.attempts.length > 0)
    .map((q) => ({
      name: q.title.length > 16 ? q.title.slice(0, 14) + "…" : q.title,
      value: Math.round((q.attempts.reduce((s, a) => s + (a.maxScore ? a.score / a.maxScore : 0), 0) / q.attempts.length) * 100),
    }));

  // Progress distribution
  const bands = [
    { name: "At risk (<30%)", value: enrollments.filter((e) => e.progress < 30).length },
    { name: "30–60%", value: enrollments.filter((e) => e.progress >= 30 && e.progress < 60).length },
    { name: "60–90%", value: enrollments.filter((e) => e.progress >= 60 && e.progress < 90).length },
    { name: "90%+", value: enrollments.filter((e) => e.progress >= 90).length },
  ];

  const atRisk = enrollments
    .filter((e) => e.progress < 30)
    .sort((a, b) => a.progress - b.progress)
    .slice(0, 8);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Analytics" description={isAdmin ? "Platform-wide performance and engagement." : "Across the courses you teach."} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Students" value={uniqueStudents} icon={<Users className="size-4" />} />
        <Stat label="Avg progress" value={`${avgProgress}%`} icon={<TrendingUp className="size-4" />} />
        <Stat label="Quiz attempts" value={allAttempts.length} icon={<FileQuestion className="size-4" />} />
        <Stat label="Avg quiz score" value={`${avgScore}%`} icon={<TrendingUp className="size-4" />} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-1 font-semibold">Average score by quiz</h2>
          <p className="mb-3 text-xs text-muted-foreground">How students perform on each assessment.</p>
          <ScoreBarChart data={scoreData} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-1 font-semibold">Progress distribution</h2>
          <p className="mb-3 text-xs text-muted-foreground">Where your learners are in their courses.</p>
          <ProgressDonut data={bands} />
          <div className="mt-3 flex flex-wrap justify-center gap-3 text-xs">
            {bands.map((b, i) => (
              <span key={b.name} className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: ["#ef4444", "#f59e0b", "#6366f1", "#10b981"][i] }} />
                {b.name}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* At-risk students */}
      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border p-5">
          <AlertTriangle className="size-5 text-warning" />
          <h2 className="font-semibold">Students who may need help</h2>
        </div>
        {atRisk.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No at-risk students — everyone&apos;s progressing well. 🎉</p>
        ) : (
          <ul className="divide-y divide-border">
            {atRisk.map((e) => (
              <li key={e.id} className="flex items-center gap-3 p-4">
                <Avatar name={e.user.name} src={e.user.avatarUrl} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{e.user.name}</div>
                  <div className="text-xs text-muted-foreground">{e.course.title}</div>
                </div>
                <div className="flex w-32 items-center gap-2">
                  <Progress value={e.progress} />
                  <span className="text-xs text-muted-foreground">{Math.round(e.progress)}%</span>
                </div>
                <Badge tone="warning">At risk</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
