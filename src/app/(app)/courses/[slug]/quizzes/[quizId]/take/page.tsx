import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FileQuestion, Send } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { submitQuizAttemptAction } from "../../../../assessment-actions";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Take quiz" };

export default async function TakeQuizPage({
  params,
}: {
  params: Promise<{ slug: string; quizId: string }>;
}) {
  const { slug, quizId } = await params;
  const user = await requireUser();
  const role = user.role as Role;
  const quiz = await db.quiz.findUnique({
    where: { id: quizId },
    include: { course: true, questions: { orderBy: { order: "asc" } } },
  });
  if (!quiz || quiz.course.slug !== slug) notFound();

  const isOwner = quiz.course.instructorId === user.id || role === "ADMIN";
  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: quiz.courseId } },
  });
  if (!enrollment && !isOwner) redirect(`/courses/${slug}/quizzes/${quizId}`);
  if (!quiz.published && !isOwner) notFound();
  if (quiz.questions.length === 0) redirect(`/courses/${slug}/quizzes/${quizId}`);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-2">
        <Badge tone="primary"><FileQuestion className="size-3.5" /> Quiz</Badge>
        <span className="text-sm text-muted-foreground">{quiz.questions.length} questions</span>
      </div>
      <h1 className="mt-2 text-2xl font-bold tracking-tight">{quiz.title}</h1>

      <form action={submitQuizAttemptAction} className="mt-6 space-y-4">
        <input type="hidden" name="quizId" value={quizId} />
        <input type="hidden" name="slug" value={slug} />

        {quiz.questions.map((q, i) => {
          const options = JSON.parse(q.options) as string[];
          return (
            <Card key={q.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{i + 1}. {q.prompt}</p>
                <Badge tone="neutral">{q.points} pt</Badge>
              </div>

              {(q.type === "MCQ" || q.type === "TRUE_FALSE") && (
                <div className="mt-3 space-y-2">
                  {options.map((o) => (
                    <label key={o} className="flex cursor-pointer items-center gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm transition has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                      <input type="radio" name={`q_${q.id}`} value={o} className="accent-[var(--primary)]" />
                      {o}
                    </label>
                  ))}
                </div>
              )}

              {q.type === "SHORT" && (
                <Textarea name={`q_${q.id}`} placeholder="Type your answer…" className="mt-3" />
              )}
            </Card>
          );
        })}

        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">Objective questions are graded instantly; short answers are graded by AI.</p>
          <Button type="submit" size="lg"><Send className="size-4" /> Submit quiz</Button>
        </div>
      </form>
    </div>
  );
}
