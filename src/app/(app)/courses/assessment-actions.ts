"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getAI } from "@/lib/ai";
import { awardXp, awardBadge } from "@/lib/gamification";
import { XP } from "@/lib/constants";
import { saveUpload } from "@/lib/uploads";

const norm = (s: string) => s.trim().toLowerCase();

async function requireCourseOwnerByCourseId(courseId: string) {
  const user = await requireUser();
  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) throw new Error("Course not found");
  if (course.instructorId !== user.id && user.role !== "ADMIN") throw new Error("Not allowed");
  return { user, course };
}

/* ============================ QUIZZES (instructor) ======================== */

export async function createQuizAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { user, course } = await requireCourseOwnerByCourseId(courseId);
  const quiz = await db.quiz.create({
    data: {
      courseId,
      title: String(formData.get("title") || "New quiz"),
      description: String(formData.get("description") || ""),
    },
  });
  // Teacher gamification: authoring a quiz earns the Quiz Author badge.
  await awardBadge(user.id, "quiz-author");
  redirect(`/courses/${course.slug}/quizzes/${quiz.id}/edit`);
}

export async function togglePublishQuizAction(formData: FormData) {
  const quizId = String(formData.get("quizId"));
  const quiz = await db.quiz.findUnique({ where: { id: quizId }, include: { course: true } });
  if (!quiz) throw new Error("Quiz not found");
  await requireCourseOwnerByCourseId(quiz.courseId);
  // Can't publish a quiz with no questions.
  const qCount = await db.question.count({ where: { quizId } });
  if (!quiz.published && qCount === 0) throw new Error("Add at least one question first");
  await db.quiz.update({ where: { id: quizId }, data: { published: !quiz.published } });
  revalidatePath(`/courses/${quiz.course.slug}/quizzes/${quizId}/edit`);
  revalidatePath(`/courses/${quiz.course.slug}`);
}

export async function deleteQuizAction(formData: FormData) {
  const quizId = String(formData.get("quizId"));
  const quiz = await db.quiz.findUnique({ where: { id: quizId }, include: { course: true } });
  if (!quiz) throw new Error("Quiz not found");
  await requireCourseOwnerByCourseId(quiz.courseId);
  await db.quiz.delete({ where: { id: quizId } });
  redirect(`/courses/${quiz.course.slug}`);
}

export async function addQuestionAction(formData: FormData) {
  const quizId = String(formData.get("quizId"));
  const quiz = await db.quiz.findUnique({ where: { id: quizId }, include: { course: true } });
  if (!quiz) throw new Error("Quiz not found");
  await requireCourseOwnerByCourseId(quiz.courseId);

  const type = String(formData.get("type") || "MCQ");
  let options: string[] = [];
  let correctAnswer = String(formData.get("correctAnswer") || "").trim();

  if (type === "MCQ") {
    options = [1, 2, 3, 4]
      .map((i) => String(formData.get(`option${i}`) || "").trim())
      .filter(Boolean);
  } else if (type === "TRUE_FALSE") {
    options = ["True", "False"];
    if (!["true", "false"].includes(norm(correctAnswer))) correctAnswer = "True";
    correctAnswer = norm(correctAnswer) === "true" ? "True" : "False";
  }

  const order = await db.question.count({ where: { quizId } });
  await db.question.create({
    data: {
      quizId,
      type,
      prompt: String(formData.get("prompt") || ""),
      options: JSON.stringify(options),
      correctAnswer,
      explanation: String(formData.get("explanation") || ""),
      difficulty: String(formData.get("difficulty") || "Medium"),
      points: Math.max(1, Number(formData.get("points") || 1)),
      topic: String(formData.get("topic") || ""),
      order,
    },
  });
  revalidatePath(`/courses/${quiz.course.slug}/quizzes/${quizId}/edit`);
}

export type GenState = { error?: string; added?: number } | null;

export async function generateQuestionsAction(_prev: GenState, formData: FormData): Promise<GenState> {
  const quizId = String(formData.get("quizId"));
  const quiz = await db.quiz.findUnique({ where: { id: quizId }, include: { course: true } });
  if (!quiz) return { error: "Quiz not found" };
  await requireCourseOwnerByCourseId(quiz.courseId);

  // Gather the course's material text as the source.
  const materials = await db.material.findMany({
    where: { lesson: { module: { courseId: quiz.courseId } }, textContent: { not: "" } },
    select: { textContent: true },
  });
  const sourceText = materials.map((m) => m.textContent).join("\n\n").trim();
  if (sourceText.length < 50) {
    return { error: "Add some lesson materials with text first — the AI needs content to work from." };
  }

  const count = Math.min(10, Math.max(1, Number(formData.get("count") || 5)));
  const difficulty = String(formData.get("difficulty") || "Medium") as "Easy" | "Medium" | "Hard";

  const generated = await getAI().generateQuestions({ sourceText, count, difficulty });
  if (generated.length === 0) return { error: "The AI couldn't generate questions. Try again." };

  const start = await db.question.count({ where: { quizId } });
  await db.question.createMany({
    data: generated.map((q, i) => ({
      quizId,
      type: q.type,
      prompt: q.prompt,
      options: JSON.stringify(q.options ?? []),
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      difficulty: q.difficulty,
      topic: q.topic,
      points: 1,
      order: start + i,
    })),
  });

  revalidatePath(`/courses/${quiz.course.slug}/quizzes/${quizId}/edit`);
  return { added: generated.length };
}

export async function deleteQuestionAction(formData: FormData) {
  const quizId = String(formData.get("quizId"));
  const quiz = await db.quiz.findUnique({ where: { id: quizId }, include: { course: true } });
  if (!quiz) throw new Error("Quiz not found");
  await requireCourseOwnerByCourseId(quiz.courseId);
  await db.question.delete({ where: { id: String(formData.get("questionId")) } });
  revalidatePath(`/courses/${quiz.course.slug}/quizzes/${quizId}/edit`);
}

/* ============================== QUIZZES (student) ========================= */

export async function submitQuizAttemptAction(formData: FormData) {
  const user = await requireUser();
  const quizId = String(formData.get("quizId"));
  const slug = String(formData.get("slug"));
  const quiz = await db.quiz.findUnique({
    where: { id: quizId },
    include: { questions: { orderBy: { order: "asc" } } },
  });
  if (!quiz) throw new Error("Quiz not found");

  let score = 0;
  let maxScore = 0;
  const answerRows: {
    questionId: string;
    answer: string;
    isCorrect: boolean;
    pointsEarned: number;
    feedback: string;
  }[] = [];

  for (const q of quiz.questions) {
    maxScore += q.points;
    const given = String(formData.get(`q_${q.id}`) || "").trim();

    if (q.type === "SHORT") {
      const result = await getAI().gradeShortAnswer({
        question: q.prompt,
        expected: q.correctAnswer,
        answer: given,
        maxPoints: q.points,
      });
      const earned = Math.max(0, Math.min(q.points, result.score));
      score += earned;
      answerRows.push({
        questionId: q.id,
        answer: given,
        isCorrect: earned >= q.points * 0.6,
        pointsEarned: earned,
        feedback: result.feedback,
      });
    } else {
      const correct = norm(given) === norm(q.correctAnswer) && given !== "";
      const earned = correct ? q.points : 0;
      score += earned;
      answerRows.push({ questionId: q.id, answer: given, isCorrect: correct, pointsEarned: earned, feedback: "" });
    }
  }

  const attempt = await db.quizAttempt.create({
    data: {
      quizId,
      userId: user.id,
      score,
      maxScore,
      submittedAt: new Date(),
      answers: { create: answerRows },
    },
  });

  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
  if (pct >= 100) {
    await awardXp(user.id, XP.QUIZ_PERFECT, `Perfect score on "${quiz.title}"`);
    await awardBadge(user.id, "quiz-ace");
  } else if (pct >= 60) {
    await awardXp(user.id, XP.QUIZ_PASS, `Passed "${quiz.title}"`);
  }

  revalidatePath(`/courses/${slug}`);
  redirect(`/courses/${slug}/quizzes/${quizId}/results/${attempt.id}`);
}

/* ============================ ASSIGNMENTS (instructor) =================== */

export async function createAssignmentAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { course } = await requireCourseOwnerByCourseId(courseId);
  const due = String(formData.get("dueDate") || "");
  await db.assignment.create({
    data: {
      courseId,
      title: String(formData.get("title") || "New assignment"),
      description: String(formData.get("description") || ""),
      maxPoints: Math.max(1, Number(formData.get("maxPoints") || 100)),
      dueDate: due ? new Date(due) : null,
    },
  });
  revalidatePath(`/courses/${course.slug}`);
  revalidatePath(`/courses/${course.slug}/manage`);
}

export async function deleteAssignmentAction(formData: FormData) {
  const assignmentId = String(formData.get("assignmentId"));
  const a = await db.assignment.findUnique({ where: { id: assignmentId }, include: { course: true } });
  if (!a) throw new Error("Assignment not found");
  await requireCourseOwnerByCourseId(a.courseId);
  await db.assignment.delete({ where: { id: assignmentId } });
  revalidatePath(`/courses/${a.course.slug}`);
}

export async function gradeSubmissionAction(formData: FormData) {
  const submissionId = String(formData.get("submissionId"));
  const sub = await db.submission.findUnique({
    where: { id: submissionId },
    include: { assignment: { include: { course: true } } },
  });
  if (!sub) throw new Error("Submission not found");
  await requireCourseOwnerByCourseId(sub.assignment.courseId);
  const grade = Math.max(0, Math.min(sub.assignment.maxPoints, Number(formData.get("grade") || 0)));
  await db.submission.update({
    where: { id: submissionId },
    data: { grade, feedback: String(formData.get("feedback") || ""), status: "GRADED" },
  });
  revalidatePath(`/courses/${sub.assignment.course.slug}/assignments/${sub.assignmentId}`);
}

/* ============================ ASSIGNMENTS (student) ====================== */

export async function submitAssignmentAction(formData: FormData) {
  const user = await requireUser();
  const assignmentId = String(formData.get("assignmentId"));
  const slug = String(formData.get("slug"));
  const a = await db.assignment.findUnique({ where: { id: assignmentId } });
  if (!a) throw new Error("Assignment not found");

  let fileUrl: string | null = null;
  const file = formData.get("file");
  if (file instanceof File && file.size > 0) {
    fileUrl = await saveUpload(file, "sub-");
  }

  const existing = await db.submission.findUnique({
    where: { assignmentId_userId: { assignmentId, userId: user.id } },
  });

  await db.submission.upsert({
    where: { assignmentId_userId: { assignmentId, userId: user.id } },
    update: { content: String(formData.get("content") || ""), fileUrl: fileUrl ?? undefined },
    create: {
      assignmentId,
      userId: user.id,
      content: String(formData.get("content") || ""),
      fileUrl,
    },
  });

  if (!existing) await awardXp(user.id, XP.ASSIGNMENT_SUBMIT, "Submitted an assignment");
  revalidatePath(`/courses/${slug}/assignments/${assignmentId}`);
}
