import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookOpen,
  Users,
  Layers,
  FileText,
  CheckCircle2,
  Circle,
  Lock,
  Settings,
  PlayCircle,
  Sparkles,
  FileQuestion,
  ClipboardList,
  MessageSquare,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCourseBySlug, flattenLessons, getCompletedLessonIds } from "@/lib/courses";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { buttonVariants } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { EnrollForm } from "@/components/enroll-form";
import type { Role } from "@/lib/constants";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  return { title: course?.title ?? "Course" };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();
  const role = user.role as Role;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const isOwner = course.instructorId === user.id || role === "ADMIN";
  if (!course.published && !isOwner) notFound();

  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });
  const lessons = flattenLessons(course);
  const completed = await getCompletedLessonIds(user.id, lessons.map((l) => l.id));
  const canLearn = !!enrollment || isOwner;
  const nextLesson = lessons.find((l) => !completed.has(l.id)) ?? lessons[0];
  const totalMaterials = lessons.reduce((s, l) => s + l.materials.length, 0);

  const [quizzes, assignments] = await Promise.all([
    db.quiz.findMany({
      where: { courseId: course.id, ...(isOwner ? {} : { published: true }) },
      include: { _count: { select: { questions: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.assignment.findMany({ where: { courseId: course.id }, orderBy: { createdAt: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-5xl">
      {/* Hero */}
      <Card className="overflow-hidden">
        <div className="relative h-32" style={{ background: course.coverColor }}>
          <div className="absolute inset-0 opacity-25 [background:radial-gradient(20rem_20rem_at_85%_-30%,white,transparent_60%)]" />
        </div>
        <div className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone="primary">{course.category}</Badge>
                <Badge tone="neutral">{course.level}</Badge>
                {!course.published && <Badge tone="warning">Draft</Badge>}
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">{course.title}</h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{course.description}</p>
              <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <Avatar name={course.instructor.name} src={course.instructor.avatarUrl} size={24} />
                {course.instructor.name}
              </div>
            </div>
            <div className="flex gap-2">
              {isOwner && (
                <>
                  <Link href={`/courses/${slug}/students`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    <Users className="size-4" /> Students
                  </Link>
                  <Link href={`/courses/${slug}/manage`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    <Settings className="size-4" /> Manage
                  </Link>
                </>
              )}
              {canLearn && lessons.length > 0 && (
                <Link href={`/courses/${slug}/lessons/${nextLesson.id}`} className={buttonVariants({ size: "sm" })}>
                  <PlayCircle className="size-4" /> {completed.size > 0 ? "Continue" : "Start"}
                </Link>
              )}
              {canLearn && (
                <Link href={`/tutor?course=${course.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <Sparkles className="size-4" /> Ask AI
                </Link>
              )}
              {canLearn && (
                <Link href={`/courses/${slug}/discussion`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <MessageSquare className="size-4" /> Discussion
                </Link>
              )}
            </div>
          </div>

          {/* Stats / progress */}
          <div className="mt-5 grid gap-4 sm:grid-cols-4">
            <Meta icon={<Layers className="size-4" />} label="Modules" value={course.modules.length} />
            <Meta icon={<BookOpen className="size-4" />} label="Lessons" value={lessons.length} />
            <Meta icon={<FileText className="size-4" />} label="Materials" value={totalMaterials} />
            <Meta icon={<Users className="size-4" />} label="Students" value={course._count.enrollments} />
          </div>

          {canLearn && lessons.length > 0 && (
            <div className="mt-5">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">Your progress</span>
                <span className="text-muted-foreground">
                  {completed.size}/{lessons.length} lessons
                </span>
              </div>
              <Progress value={enrollment?.progress ?? (lessons.length ? (completed.size / lessons.length) * 100 : 0)} />
            </div>
          )}

          {!canLearn && (
            <EnrollForm
              courseId={course.id}
              policy={course.enrollmentPolicy}
              allowedDomain={course.allowedDomain}
            />
          )}
        </div>
      </Card>

      {/* Curriculum */}
      <div className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Curriculum</h2>
        {course.modules.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            No content yet.{isOwner && " Use Manage to add modules and lessons."}
          </Card>
        ) : (
          <div className="space-y-5">
            {course.modules.map((m) => (
              <Card key={m.id} className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-border bg-muted/40 px-5 py-3">
                  <h3 className="font-semibold">{m.title}</h3>
                  <span className="text-xs text-muted-foreground">{m.lessons.length} lessons</span>
                </div>
                <ul className="divide-y divide-border">
                  {m.lessons.map((l) => {
                    const done = completed.has(l.id);
                    const row = (
                      <div className="flex items-center gap-3 px-5 py-3.5">
                        {!canLearn ? (
                          <Lock className="size-5 shrink-0 text-muted-foreground" />
                        ) : done ? (
                          <CheckCircle2 className="size-5 shrink-0 text-success" />
                        ) : (
                          <Circle className="size-5 shrink-0 text-muted-foreground" />
                        )}
                        <span className={`flex-1 text-sm ${done ? "text-muted-foreground line-through" : "font-medium"}`}>
                          {l.title}
                        </span>
                        {l.materials.length > 0 && (
                          <span className="text-xs text-muted-foreground">{l.materials.length} materials</span>
                        )}
                      </div>
                    );
                    return (
                      <li key={l.id}>
                        {canLearn ? (
                          <Link href={`/courses/${slug}/lessons/${l.id}`} className="block transition hover:bg-muted/50">
                            {row}
                          </Link>
                        ) : (
                          row
                        )}
                      </li>
                    );
                  })}
                  {m.lessons.length === 0 && (
                    <li className="px-5 py-3.5 text-sm text-muted-foreground">No lessons yet.</li>
                  )}
                </ul>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Assessments */}
      {(quizzes.length > 0 || assignments.length > 0) && (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <FileQuestion className="size-5 text-primary" /> Quizzes
            </h2>
            <div className="space-y-2">
              {quizzes.length === 0 && <Card className="p-4 text-sm text-muted-foreground">No quizzes yet.</Card>}
              {quizzes.map((q) => (
                <Link key={q.id} href={`/courses/${slug}/quizzes/${q.id}`}>
                  <Card className="flex items-center justify-between p-4 transition hover:shadow-md">
                    <div>
                      <div className="font-medium">{q.title}</div>
                      <div className="text-xs text-muted-foreground">{q._count.questions} questions</div>
                    </div>
                    {isOwner && !q.published && <Badge tone="warning">Draft</Badge>}
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <ClipboardList className="size-5 text-accent" /> Assignments
            </h2>
            <div className="space-y-2">
              {assignments.length === 0 && <Card className="p-4 text-sm text-muted-foreground">No assignments yet.</Card>}
              {assignments.map((a) => (
                <Link key={a.id} href={`/courses/${slug}/assignments/${a.id}`}>
                  <Card className="flex items-center justify-between p-4 transition hover:shadow-md">
                    <div>
                      <div className="font-medium">{a.title}</div>
                      <div className="text-xs text-muted-foreground">{a.maxPoints} points</div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Meta({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-muted/50 px-3 py-2.5">
      <span className="grid size-8 place-items-center rounded-lg bg-card text-primary">{icon}</span>
      <div className="leading-tight">
        <div className="text-sm font-semibold">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}
