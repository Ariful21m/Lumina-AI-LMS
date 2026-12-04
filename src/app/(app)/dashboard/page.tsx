import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Trophy,
  Users,
  FileQuestion,
  ArrowRight,
  Sparkles,
  Flame,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { levelFromXp, REVIEW_LABEL, type Role, type ReviewStatus } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/card";
import { Stat, EmptyState } from "@/components/ui/stat";
import { Progress, Ring } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { RecommendationsPanel } from "@/components/recommendations-panel";

export default async function DashboardPage() {
  const user = await requireUser();
  const role = user.role as Role;
  if (role === "INSTRUCTOR") return <InstructorDashboard userId={user.id} name={user.name} />;
  if (role === "ADMIN") return <AdminDashboard name={user.name} />;
  return <StudentDashboard userId={user.id} name={user.name} xp={user.xp} streak={user.streak} gamification={user.gamification} />;
}

/* -------------------------------------------------------------------------- */
async function StudentDashboard({
  userId,
  name,
  xp,
  streak,
  gamification,
}: {
  userId: string;
  name: string;
  xp: number;
  streak: number;
  gamification: boolean;
}) {
  const [enrollments, completedLessons, attempts, badgeCount, recs] = await Promise.all([
    db.enrollment.findMany({
      where: { userId },
      include: { course: true },
      orderBy: { enrolledAt: "desc" },
    }),
    db.lessonProgress.count({ where: { userId, completed: true } }),
    db.quizAttempt.findMany({ where: { userId, submittedAt: { not: null } } }),
    db.userBadge.count({ where: { userId } }),
    db.recommendation.findMany({ where: { userId, courseId: null }, orderBy: { createdAt: "desc" } }),
  ]);

  const avgScore =
    attempts.length > 0
      ? Math.round(
          (attempts.reduce((s, a) => s + (a.maxScore > 0 ? a.score / a.maxScore : 0), 0) /
            attempts.length) *
            100,
        )
      : null;
  const { level, into, needed } = levelFromXp(xp);

  return (
    <div className="mx-auto max-w-6xl">
      {/* Hero */}
      <Card className="mb-6 overflow-hidden">
        <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <p className="text-sm text-muted-foreground">Welcome back,</p>
            <h1 className="text-2xl font-bold tracking-tight">{name.split(" ")[0]} 👋</h1>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              {gamification
                ? `You're on a ${streak}-day streak. Keep the momentum — pick up where you left off.`
                : "Pick up where you left off."}
            </p>
            {gamification && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="warning"><Flame className="size-3.5" /> {streak}-day streak</Badge>
                <Badge tone="primary"><Sparkles className="size-3.5" /> Level {level}</Badge>
              </div>
            )}
          </div>
          {gamification && (
            <div className="flex items-center gap-4 justify-self-start sm:justify-self-end">
              <Ring value={Math.round((into / needed) * 100)} size={104} stroke={9}>
                <div className="text-center">
                  <div className="text-xl font-bold">{level}</div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">level</div>
                </div>
              </Ring>
              <div className="text-sm">
                <div className="font-semibold">{xp} XP</div>
                <div className="text-muted-foreground">{needed - into} XP to level {level + 1}</div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Enrolled courses" value={enrollments.length} icon={<BookOpen className="size-4" />} />
        <Stat label="Lessons completed" value={completedLessons} icon={<CheckCircle2 className="size-4" />} />
        <Stat label="Avg quiz score" value={avgScore === null ? "—" : `${avgScore}%`} icon={<FileQuestion className="size-4" />} />
        {gamification && <Stat label="Badges earned" value={badgeCount} icon={<Trophy className="size-4" />} />}
      </div>

      {/* Continue learning */}
      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Continue learning</h2>
          <Link href="/courses" className="text-sm font-medium text-primary hover:underline">
            Browse all courses
          </Link>
        </div>
        {enrollments.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="size-6" />}
            title="No courses yet"
            description="Enroll in a course to start your learning journey."
            action={<Link href="/courses" className={buttonVariants({ size: "sm" })}>Explore courses</Link>}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {enrollments.map((e) => (
              <Link key={e.id} href={`/courses/${e.course.slug}`}>
                <Card className="group p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="flex items-start gap-3">
                    <span
                      className="grid size-11 shrink-0 place-items-center rounded-xl text-white"
                      style={{ background: e.course.coverColor }}
                    >
                      <BookOpen className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate font-semibold">{e.course.title}</h3>
                      </div>
                      <p className="text-xs text-muted-foreground">{e.course.category} · {e.course.level}</p>
                      <div className="mt-3 flex items-center gap-3">
                        <Progress value={e.progress} className="flex-1" />
                        <span className="text-xs font-medium text-muted-foreground">{Math.round(e.progress)}%</span>
                      </div>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        <RecommendationsPanel recs={recs} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
async function InstructorDashboard({ userId, name }: { userId: string; name: string }) {
  const courses = await db.course.findMany({
    where: { instructorId: userId },
    include: { _count: { select: { enrollments: true, quizzes: true } } },
  });
  const courseIds = courses.map((c) => c.id);
  const [students, ungraded] = await Promise.all([
    db.enrollment.count({ where: { courseId: { in: courseIds } } }),
    db.submission.count({ where: { assignment: { courseId: { in: courseIds } }, status: "SUBMITTED" } }),
  ]);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold tracking-tight">Hi {name.split(" ")[0]} 👋</h1>
      <p className="mt-1 text-sm text-muted-foreground">Here&apos;s how your courses are doing.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Courses" value={courses.length} icon={<BookOpen className="size-4" />} />
        <Stat label="Total students" value={students} icon={<Users className="size-4" />} />
        <Stat label="Quizzes" value={courses.reduce((s, c) => s + c._count.quizzes, 0)} icon={<FileQuestion className="size-4" />} />
        <Stat label="To grade" value={ungraded} icon={<CheckCircle2 className="size-4" />} hint="Pending submissions" />
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Your courses</h2>
        <Link href="/courses/new" className={buttonVariants({ size: "sm" })}>New course</Link>
      </div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {courses.map((c) => (
          <Link key={c.id} href={`/courses/${c.slug}`}>
            <Card className="p-5 transition hover:shadow-lg">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl text-white" style={{ background: c.coverColor }}>
                  <BookOpen className="size-5" />
                </span>
                <div>
                  <h3 className="font-semibold">{c.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {c._count.enrollments} students · {REVIEW_LABEL[c.reviewStatus as ReviewStatus]}
                  </p>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
async function AdminDashboard({ name }: { name: string }) {
  const [users, courses, enrollments, recent] = await Promise.all([
    db.user.count(),
    db.course.count(),
    db.enrollment.count(),
    db.user.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold tracking-tight">Admin overview</h1>
      <p className="mt-1 text-sm text-muted-foreground">Welcome, {name}.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Total users" value={users} icon={<Users className="size-4" />} />
        <Stat label="Courses" value={courses} icon={<BookOpen className="size-4" />} />
        <Stat label="Enrollments" value={enrollments} icon={<GraduationCap className="size-4" />} />
      </div>

      <Card className="mt-8">
        <CardContent className="p-0">
          <div className="border-b border-border p-5 font-semibold">Recent users</div>
          <ul className="divide-y divide-border">
            {recent.map((u) => (
              <li key={u.id} className="flex items-center justify-between p-4 text-sm">
                <div>
                  <div className="font-medium">{u.name}</div>
                  <div className="text-muted-foreground">{u.email}</div>
                </div>
                <Badge tone={u.role === "ADMIN" ? "danger" : u.role === "INSTRUCTOR" ? "accent" : "primary"}>
                  {u.role}
                </Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
