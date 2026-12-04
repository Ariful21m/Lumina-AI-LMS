import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, CheckCircle2, ArrowLeft, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCourseBySlug, flattenLessons, getCompletedLessonIds } from "@/lib/courses";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { MaterialView } from "@/components/material-view";
import { completeLessonAction } from "../../../actions";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Lesson" };

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  const user = await requireUser();
  const role = user.role as Role;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const isOwner = course.instructorId === user.id || role === "ADMIN";
  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });
  if (!enrollment && !isOwner) redirect(`/courses/${slug}`);

  const lessons = flattenLessons(course);
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (index === -1) notFound();
  const lesson = lessons[index];
  const prev = lessons[index - 1];
  const next = lessons[index + 1];

  const completed = await getCompletedLessonIds(user.id, lessons.map((l) => l.id));
  const isDone = completed.has(lesson.id);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_18rem]">
      {/* Main */}
      <div className="min-w-0">
        <Link
          href={`/courses/${slug}`}
          className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> {course.title}
        </Link>

        <div className="flex items-center gap-2">
          <Badge tone="neutral">{lesson.moduleTitle}</Badge>
          <span className="text-xs text-muted-foreground">Lesson {index + 1} of {lessons.length}</span>
        </div>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight">{lesson.title}</h1>

        {lesson.content && (
          <Card className="mt-4 p-5">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{lesson.content}</p>
          </Card>
        )}

        {lesson.materials.length > 0 && (
          <div className="mt-5 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Materials</h2>
            {lesson.materials.map((m) => (
              <MaterialView key={m.id} material={m} />
            ))}
          </div>
        )}

        {lesson.materials.length === 0 && !lesson.content && (
          <Card className="mt-4 p-8 text-center text-sm text-muted-foreground">
            This lesson has no content yet.
          </Card>
        )}

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <div className="flex gap-2">
            {prev ? (
              <Link href={`/courses/${slug}/lessons/${prev.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                <ChevronLeft className="size-4" /> Previous
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={`/courses/${slug}/lessons/${next.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                Next <ChevronRight className="size-4" />
              </Link>
            )}
          </div>

          {!isOwner &&
            (isDone ? (
              <span className="inline-flex items-center gap-2 text-sm font-medium text-success">
                <CheckCircle2 className="size-5" /> Completed
              </span>
            ) : (
              <form action={completeLessonAction}>
                <input type="hidden" name="lessonId" value={lesson.id} />
                <input type="hidden" name="courseId" value={course.id} />
                <input type="hidden" name="slug" value={slug} />
                <Button type="submit" size="sm">
                  <CheckCircle2 className="size-4" /> Mark complete (+20 XP)
                </Button>
              </form>
            ))}
        </div>
      </div>

      {/* Sidebar: lesson list */}
      <aside className="hidden lg:block">
        <Card className="sticky top-20 overflow-hidden">
          <div className="border-b border-border px-4 py-3 text-sm font-semibold">Lessons</div>
          <ol className="max-h-[70vh] overflow-y-auto py-1">
            {lessons.map((l, i) => {
              const active = l.id === lesson.id;
              const done = completed.has(l.id);
              return (
                <li key={l.id}>
                  <Link
                    href={`/courses/${slug}/lessons/${l.id}`}
                    className={`flex items-center gap-2.5 px-4 py-2 text-sm transition ${active ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted"}`}
                  >
                    <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] ${done ? "bg-success text-white" : "bg-muted text-muted-foreground"}`}>
                      {done ? "✓" : i + 1}
                    </span>
                    <span className="line-clamp-1">{l.title}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <div className="border-t border-border p-3">
            <Link href={`/tutor?course=${course.id}`} className={buttonVariants({ variant: "outline", size: "sm", className: "w-full" })}>
              <Sparkles className="size-4" /> Ask the AI tutor
            </Link>
          </div>
        </Card>
      </aside>
    </div>
  );
}
