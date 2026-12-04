import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileQuestion, Play, Settings, Trophy } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Quiz" };

export default async function QuizPage({
  params,
}: {
  params: Promise<{ slug: string; quizId: string }>;
}) {
  const { slug, quizId } = await params;
  const user = await requireUser();
  const role = user.role as Role;
  const quiz = await db.quiz.findUnique({
    where: { id: quizId },
    include: { course: true, questions: { select: { points: true } } },
  });
  if (!quiz || quiz.course.slug !== slug) notFound();

  const isOwner = quiz.course.instructorId === user.id || role === "ADMIN";
  if (!quiz.published && !isOwner) notFound();

  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: quiz.courseId } },
  });
  const canTake = (!!enrollment || isOwner) && quiz.questions.length > 0 && quiz.published;
  const totalPoints = quiz.questions.reduce((s, q) => s + q.points, 0);

  const attempts = await db.quizAttempt.findMany({
    where: { quizId, userId: user.id, submittedAt: { not: null } },
    orderBy: { submittedAt: "desc" },
  });
  const best = attempts.reduce((m, a) => Math.max(m, a.maxScore ? (a.score / a.maxScore) * 100 : 0), 0);

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/courses/${slug}`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {quiz.course.title}
      </Link>

      <Card className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Badge tone="primary"><FileQuestion className="size-3.5" /> Quiz</Badge>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">{quiz.title}</h1>
            {quiz.description && <p className="mt-1 text-sm text-muted-foreground">{quiz.description}</p>}
          </div>
          {isOwner && (
            <Link href={`/courses/${slug}/quizzes/${quizId}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Settings className="size-4" /> Edit
            </Link>
          )}
        </div>

        <div className="mt-4 flex gap-6 text-sm">
          <div><span className="font-semibold">{quiz.questions.length}</span> <span className="text-muted-foreground">questions</span></div>
          <div><span className="font-semibold">{totalPoints}</span> <span className="text-muted-foreground">points</span></div>
          {attempts.length > 0 && (
            <div className="flex items-center gap-1.5 text-success"><Trophy className="size-4" /> Best {Math.round(best)}%</div>
          )}
        </div>

        {canTake ? (
          <Link href={`/courses/${slug}/quizzes/${quizId}/take`} className={buttonVariants({ size: "lg", className: "mt-5" })}>
            <Play className="size-4" /> {attempts.length > 0 ? "Retake quiz" : "Start quiz"}
          </Link>
        ) : (
          <p className="mt-5 text-sm text-muted-foreground">
            {!quiz.published ? "This quiz isn't published yet." : !enrollment ? "Enroll in the course to take this quiz." : "No questions yet."}
          </p>
        )}
      </Card>

      {attempts.length > 0 && (
        <Card className="mt-6 overflow-hidden">
          <div className="border-b border-border p-4 font-semibold">Your attempts</div>
          <ul className="divide-y divide-border">
            {attempts.map((a) => {
              const pct = a.maxScore ? Math.round((a.score / a.maxScore) * 100) : 0;
              return (
                <li key={a.id}>
                  <Link href={`/courses/${slug}/quizzes/${quizId}/results/${a.id}`} className="flex items-center justify-between px-4 py-3 text-sm transition hover:bg-muted/50">
                    <span className="text-muted-foreground">{formatDate(a.submittedAt)}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-medium">{a.score}/{a.maxScore}</span>
                      <Badge tone={pct >= 60 ? "success" : "danger"}>{pct}%</Badge>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
