"use server";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getAI, retrieve } from "@/lib/ai";
import { awardBadge } from "@/lib/gamification";

export type TutorReply = { answer: string; sources: string[] };

export async function askTutorAction(courseId: string, question: string): Promise<TutorReply> {
  const user = await requireUser();
  const q = question.trim();
  if (!q) return { answer: "Ask me anything about this course.", sources: [] };

  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) return { answer: "I couldn't find that course.", sources: [] };

  const enrolled = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId } },
  });
  const isOwner = course.instructorId === user.id || user.role === "ADMIN";
  if (!enrolled && !isOwner) {
    return { answer: "Enroll in this course to use its AI tutor.", sources: [] };
  }

  // Retrieve grounding context from the course materials.
  const top = await retrieve(courseId, q, 4);
  const context = top.map((t) => t.chunk).join("\n\n");
  const sources = top.filter((t) => t.score > 0.12).map((t) => t.chunk.slice(0, 200).trim());

  // Session + history.
  let session = await db.chatSession.findFirst({ where: { userId: user.id, courseId } });
  if (!session) session = await db.chatSession.create({ data: { userId: user.id, courseId } });
  const prior = await db.chatMessage.findMany({
    where: { sessionId: session.id },
    orderBy: { createdAt: "asc" },
    take: 10,
  });
  const history = prior.map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  const { answer } = await getAI().tutorAnswer({
    question: q,
    context,
    history,
    courseTitle: course.title,
  });

  await db.chatMessage.create({ data: { sessionId: session.id, role: "user", content: q } });
  await db.chatMessage.create({
    data: { sessionId: session.id, role: "assistant", content: answer, sources: JSON.stringify(sources) },
  });

  // "Curious Mind" badge after 10 questions.
  const asked = await db.chatMessage.count({ where: { sessionId: session.id, role: "user" } });
  if (asked >= 10) await awardBadge(user.id, "curious");

  return { answer, sources };
}
