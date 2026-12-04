"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getAI } from "@/lib/ai";

export type RecState = { error?: string; count?: number } | null;

/** Compute weak topics from quiz mistakes and (re)generate AI recommendations. */
export async function refreshRecommendationsAction(_prev: RecState, formData: FormData): Promise<RecState> {
  const user = await requireUser();
  const courseId = String(formData.get("courseId") || "") || null;

  const attempts = await db.quizAttempt.findMany({
    where: { userId: user.id, submittedAt: { not: null }, ...(courseId ? { quiz: { courseId } } : {}) },
    include: {
      quiz: { include: { course: { select: { title: true } } } },
      answers: { include: { question: { select: { topic: true } } } },
    },
    orderBy: { submittedAt: "desc" },
    take: 10,
  });

  const counts = new Map<string, number>();
  for (const a of attempts)
    for (const ans of a.answers)
      if (!ans.isCorrect && ans.question.topic)
        counts.set(ans.question.topic, (counts.get(ans.question.topic) || 0) + 1);
  const weakTopics = [...counts.entries()].sort((x, y) => y[1] - x[1]).map((e) => e[0]).slice(0, 4);

  const recent = attempts.slice(0, 5);
  const recentScore = recent.length
    ? (recent.reduce((s, a) => s + (a.maxScore ? a.score / a.maxScore : 0), 0) / recent.length) * 100
    : 0;
  const courseTitle = courseId ? attempts[0]?.quiz.course.title ?? "your course" : "your courses";

  const recs = await getAI().recommend({ courseTitle, weakTopics, recentScore });

  await db.recommendation.deleteMany({
    where: courseId ? { userId: user.id, courseId } : { userId: user.id, courseId: null },
  });
  await db.recommendation.createMany({
    data: recs.map((r) => ({ userId: user.id, courseId, type: r.type, title: r.title, reason: r.reason })),
  });

  revalidatePath("/dashboard");
  revalidatePath("/path");
  return { count: recs.length };
}
