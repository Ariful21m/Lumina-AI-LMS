import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2, CheckCircle2, Eye } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { QuestionForm } from "@/components/question-form";
import { AIGenerateQuestions } from "@/components/ai-generate-questions";
import { togglePublishQuizAction, deleteQuizAction, deleteQuestionAction } from "../../../../assessment-actions";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Edit quiz" };

export default async function QuizEditPage({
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
  if (quiz.course.instructorId !== user.id && role !== "ADMIN") notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/courses/${slug}/manage`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to manage
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{quiz.title}</h1>
          <Badge tone={quiz.published ? "success" : "warning"}>{quiz.published ? "Published" : "Draft"}</Badge>
        </div>
        <div className="flex gap-2">
          <Link href={`/courses/${slug}/quizzes/${quizId}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Eye className="size-4" /> Preview
          </Link>
          <form action={togglePublishQuizAction}>
            <input type="hidden" name="quizId" value={quizId} />
            <Button type="submit" size="sm" variant={quiz.published ? "outline" : "primary"}>
              {quiz.published ? "Unpublish" : "Publish"}
            </Button>
          </form>
        </div>
      </div>
      {quiz.description && <p className="mt-1 text-sm text-muted-foreground">{quiz.description}</p>}

      {/* Questions */}
      <h2 className="mt-6 text-lg font-semibold">Questions ({quiz.questions.length})</h2>
      <div className="mt-3 space-y-3">
        {quiz.questions.map((q, i) => {
          const options = JSON.parse(q.options) as string[];
          return (
            <Card key={q.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">{q.type === "TRUE_FALSE" ? "T/F" : q.type}</Badge>
                    <Badge tone="primary">{q.points} pt</Badge>
                    <Badge tone="accent">{q.difficulty}</Badge>
                  </div>
                  <p className="mt-2 font-medium">{i + 1}. {q.prompt}</p>
                  {options.length > 0 && (
                    <ul className="mt-2 space-y-1 text-sm">
                      {options.map((o) => (
                        <li key={o} className={`flex items-center gap-1.5 ${o === q.correctAnswer ? "font-medium text-success" : "text-muted-foreground"}`}>
                          {o === q.correctAnswer ? <CheckCircle2 className="size-3.5" /> : <span className="size-3.5" />}
                          {o}
                        </li>
                      ))}
                    </ul>
                  )}
                  {q.type === "SHORT" && (
                    <p className="mt-2 text-sm text-muted-foreground">Model answer: {q.correctAnswer}</p>
                  )}
                </div>
                <form action={deleteQuestionAction}>
                  <input type="hidden" name="quizId" value={quizId} />
                  <input type="hidden" name="questionId" value={q.id} />
                  <button className="text-muted-foreground transition hover:text-danger"><Trash2 className="size-4" /></button>
                </form>
              </div>
            </Card>
          );
        })}
        {quiz.questions.length === 0 && (
          <Card className="p-6 text-center text-sm text-muted-foreground">No questions yet — add one below.</Card>
        )}
      </div>

      <div className="mt-6">
        <AIGenerateQuestions quizId={quizId} />
      </div>

      <h2 className="mt-6 mb-3 text-lg font-semibold">Add a question manually</h2>
      <QuestionForm quizId={quizId} />
    </div>
  );
}
