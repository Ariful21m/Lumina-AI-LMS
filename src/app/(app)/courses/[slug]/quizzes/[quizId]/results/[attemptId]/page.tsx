import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, XCircle, RotateCcw, ArrowLeft, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Ring } from "@/components/ui/progress";
import { buttonVariants } from "@/components/ui/button";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Quiz results" };

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ slug: string; quizId: string; attemptId: string }>;
}) {
  const { slug, quizId, attemptId } = await params;
  const user = await requireUser();
  const role = user.role as Role;

  const attempt = await db.quizAttempt.findUnique({
    where: { id: attemptId },
    include: {
      answers: true,
      quiz: { include: { course: true, questions: { orderBy: { order: "asc" } } } },
    },
  });
  if (!attempt || attempt.quizId !== quizId) notFound();
  const isOwner = attempt.quiz.course.instructorId === user.id || role === "ADMIN";
  if (attempt.userId !== user.id && !isOwner) notFound();

  const byQuestion = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const pct = attempt.maxScore ? Math.round((attempt.score / attempt.maxScore) * 100) : 0;
  const passed = pct >= 60;

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/courses/${slug}/quizzes/${quizId}`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {attempt.quiz.title}
      </Link>

      {/* Score */}
      <Card className="p-6">
        <div className="flex items-center gap-5">
          <Ring value={pct} size={96} stroke={9}>
            <span className="text-lg font-bold">{pct}%</span>
          </Ring>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {pct === 100 ? "Perfect! 🎉" : passed ? "Nice work!" : "Keep practicing"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              You scored <span className="font-semibold text-foreground">{attempt.score}</span> out of {attempt.maxScore} points.
            </p>
            <div className="mt-2 flex gap-2">
              <Badge tone={passed ? "success" : "danger"}>{passed ? "Passed" : "Below 60%"}</Badge>
              {pct === 100 && <Badge tone="accent"><Sparkles className="size-3.5" /> +80 XP & Quiz Ace badge</Badge>}
            </div>
          </div>
        </div>
        <Link href={`/courses/${slug}/quizzes/${quizId}/take`} className={buttonVariants({ variant: "outline", size: "sm", className: "mt-5" })}>
          <RotateCcw className="size-4" /> Retake quiz
        </Link>
      </Card>

      {/* Per-question review */}
      <div className="mt-6 space-y-3">
        {attempt.quiz.questions.map((q, i) => {
          const a = byQuestion.get(q.id);
          const correct = a?.isCorrect;
          const options = JSON.parse(q.options) as string[];
          return (
            <Card key={q.id} className="p-5">
              <div className="flex items-start gap-3">
                {correct ? (
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
                ) : (
                  <XCircle className="mt-0.5 size-5 shrink-0 text-danger" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{i + 1}. {q.prompt}</p>
                  <p className="mt-1.5 text-sm">
                    <span className="text-muted-foreground">Your answer: </span>
                    <span className={correct ? "text-success" : "text-danger"}>{a?.answer || "— (blank)"}</span>
                  </p>
                  {!correct && q.type !== "SHORT" && (
                    <p className="text-sm"><span className="text-muted-foreground">Correct answer: </span><span className="text-success">{q.correctAnswer}</span></p>
                  )}
                  {q.type === "SHORT" && a?.feedback && (
                    <p className="mt-1 rounded-lg bg-primary/5 px-3 py-2 text-sm">
                      <span className="font-medium text-primary">AI feedback: </span>{a.feedback}
                      <span className="ml-1 text-muted-foreground">({a.pointsEarned}/{q.points} pts)</span>
                    </p>
                  )}
                  {q.explanation && (
                    <p className="mt-1.5 text-sm text-muted-foreground">💡 {q.explanation}</p>
                  )}
                  {options.length > 0 && q.type !== "SHORT" && (
                    <p className="mt-1 text-xs text-muted-foreground">Options: {options.join(" · ")}</p>
                  )}
                </div>
                <Badge tone={correct ? "success" : "neutral"}>{a?.pointsEarned ?? 0}/{q.points}</Badge>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
