import type { Metadata } from "next";
import Link from "next/link";
import { Route, CheckCircle2, Lock, Target, PlayCircle, Trophy } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/ui/stat";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { RecommendationsPanel } from "@/components/recommendations-panel";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Learning Path" };

export default async function PathPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>;
}) {
  const { course: courseParam } = await searchParams;
  const user = await requireUser();
  const role = user.role as Role;

  const enrollments = await db.enrollment.findMany({
    where: { userId: user.id },
    include: { course: { select: { id: true, title: true, coverColor: true } } },
  });
  const owned =
    role === "INSTRUCTOR" || role === "ADMIN"
      ? await db.course.findMany({ where: { instructorId: user.id }, select: { id: true, title: true, coverColor: true } })
      : [];
  const map = new Map<string, { id: string; title: string; coverColor: string }>();
  enrollments.forEach((e) => map.set(e.course.id, e.course));
  owned.forEach((c) => map.set(c.id, c));
  const courses = [...map.values()];

  if (courses.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Learning Path" description="A personalized path that adapts to your performance." />
        <EmptyState
          icon={<Route className="size-6" />}
          title="No courses yet"
          description="Enroll in a course to get your adaptive learning path."
          action={<Link href="/courses" className={buttonVariants({ size: "sm" })}>Browse courses</Link>}
        />
      </div>
    );
  }

  const selected = (courseParam && map.has(courseParam) ? courseParam : courses[0].id) as string;

  const course = await db.course.findUnique({
    where: { id: selected },
    include: { modules: { orderBy: { order: "asc" }, include: { lessons: { orderBy: { order: "asc" } } } } },
  });
  const lessons = course ? course.modules.flatMap((m) => m.lessons) : [];

  const [completedRows, wrongAnswers, recs] = await Promise.all([
    db.lessonProgress.findMany({ where: { userId: user.id, completed: true, lessonId: { in: lessons.map((l) => l.id) } }, select: { lessonId: true } }),
    db.attemptAnswer.findMany({
      where: { isCorrect: false, attempt: { userId: user.id, quiz: { courseId: selected } } },
      include: { question: { select: { topic: true } } },
    }),
    db.recommendation.findMany({ where: { userId: user.id, courseId: selected }, orderBy: { createdAt: "desc" } }),
  ]);

  const completed = new Set(completedRows.map((r) => r.lessonId));
  const firstIncomplete = lessons.findIndex((l) => !completed.has(l.id));
  const currentLesson = firstIncomplete === -1 ? null : lessons[firstIncomplete];
  const pct = lessons.length ? Math.round((completed.size / lessons.length) * 100) : 0;

  // Weak topics from quiz mistakes
  const weakCounts = new Map<string, number>();
  for (const a of wrongAnswers) if (a.question.topic) weakCounts.set(a.question.topic, (weakCounts.get(a.question.topic) || 0) + 1);
  const weakTopics = [...weakCounts.entries()].sort((x, y) => y[1] - x[1]).map((e) => e[0]).slice(0, 4);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Learning Path" description="Your path adapts to lessons completed and quiz performance." />

      {/* Course selector */}
      <div className="mb-4 flex flex-wrap gap-2">
        {courses.map((c) => (
          <Link
            key={c.id}
            href={`/path?course=${c.id}`}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition",
              c.id === selected ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            <span className="size-2.5 rounded-full" style={{ background: c.coverColor }} />
            {c.title}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        {/* Timeline */}
        <div>
          {/* Focus banner */}
          <Card className="mb-5 overflow-hidden">
            <div className="brand-gradient p-5 text-white">
              <div className="flex items-center gap-2 text-sm font-medium opacity-90"><Target className="size-4" /> Your focus right now</div>
              {currentLesson ? (
                <>
                  <h2 className="mt-1 text-xl font-bold">{currentLesson.title}</h2>
                  <Link href={`/courses/${course!.slug}/lessons/${currentLesson.id}`} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-zinc-900">
                    <PlayCircle className="size-4" /> Continue
                  </Link>
                </>
              ) : (
                <h2 className="mt-1 flex items-center gap-2 text-xl font-bold"><Trophy className="size-5" /> Course complete — well done!</h2>
              )}
              <div className="mt-3 text-xs opacity-90">{completed.size}/{lessons.length} lessons · {pct}% complete</div>
            </div>
            {weakTopics.length > 0 && (
              <div className="p-4">
                <div className="text-xs font-medium text-muted-foreground">Flagged from your quizzes — worth reviewing:</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {weakTopics.map((t) => (
                    <Badge key={t} tone="warning"><Target className="size-3" /> {t}</Badge>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Steps */}
          <ol className="relative space-y-1 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-border">
            {lessons.map((l, i) => {
              const done = completed.has(l.id);
              const current = i === firstIncomplete;
              const weak = weakTopics.some((t) => l.title.toLowerCase().includes(t.toLowerCase()));
              return (
                <li key={l.id} className="relative flex items-center gap-3 rounded-xl py-2 pl-0 pr-2">
                  <span className={cn(
                    "z-10 grid size-8 shrink-0 place-items-center rounded-full border-2 bg-card",
                    done ? "border-success text-success" : current ? "border-primary text-primary animate-pulse-ring" : "border-border text-muted-foreground",
                  )}>
                    {done ? <CheckCircle2 className="size-4" /> : current ? <PlayCircle className="size-4" /> : <Lock className="size-3.5" />}
                  </span>
                  <Link
                    href={current || done ? `/courses/${course!.slug}/lessons/${l.id}` : "#"}
                    className={cn(
                      "flex flex-1 items-center justify-between rounded-xl px-3 py-2 text-sm transition",
                      done ? "text-muted-foreground hover:bg-muted" : current ? "bg-primary/5 font-medium" : "text-muted-foreground",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      {l.title}
                      {weak && <Badge tone="warning">Review</Badge>}
                    </span>
                    {done && <span className="text-xs text-success">Done</span>}
                    {current && <span className="text-xs text-primary">Up next</span>}
                  </Link>
                </li>
              );
            })}
            {lessons.length === 0 && (
              <li className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                This course has no lessons yet.
              </li>
            )}
          </ol>
        </div>

        {/* AI recommendations */}
        <div>
          <RecommendationsPanel recs={recs} courseId={selected} />
        </div>
      </div>
    </div>
  );
}
