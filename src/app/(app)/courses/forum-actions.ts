"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { awardXp, awardBadge } from "@/lib/gamification";
import { XP } from "@/lib/constants";

async function assertCourseAccess(courseId: string) {
  const user = await requireUser();
  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) throw new Error("Course not found");
  const enrolled = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId } },
  });
  const isOwner = course.instructorId === user.id || user.role === "ADMIN";
  if (!enrolled && !isOwner) throw new Error("Not allowed");
  return { user, course, isOwner };
}

export async function createThreadAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { user, course } = await assertCourseAccess(courseId);
  const title = String(formData.get("title") || "").trim();
  const body = String(formData.get("body") || "").trim();
  if (!title) throw new Error("Title required");
  const thread = await db.forumThread.create({
    data: { courseId, userId: user.id, title, body },
  });
  await awardXp(user.id, XP.FORUM_POST, "Started a discussion");
  redirect(`/courses/${course.slug}/discussion/${thread.id}`);
}

export async function createPostAction(formData: FormData) {
  const threadId = String(formData.get("threadId"));
  const thread = await db.forumThread.findUnique({ where: { id: threadId }, include: { course: true } });
  if (!thread) throw new Error("Thread not found");
  const { user } = await assertCourseAccess(thread.courseId);
  const body = String(formData.get("body") || "").trim();
  if (!body) return;
  await db.forumPost.create({ data: { threadId, userId: user.id, body } });
  await awardXp(user.id, XP.FORUM_POST, "Replied in a discussion");
  // Teacher gamification: a teacher helping in the forum earns the Mentor badge.
  if (user.role === "INSTRUCTOR" || user.role === "ADMIN") await awardBadge(user.id, "mentor");
  revalidatePath(`/courses/${thread.course.slug}/discussion/${threadId}`);
}

export async function togglePinThreadAction(formData: FormData) {
  const threadId = String(formData.get("threadId"));
  const thread = await db.forumThread.findUnique({ where: { id: threadId }, include: { course: true } });
  if (!thread) throw new Error("Thread not found");
  const { isOwner } = await assertCourseAccess(thread.courseId);
  if (!isOwner) throw new Error("Only the instructor can pin");
  await db.forumThread.update({ where: { id: threadId }, data: { pinned: !thread.pinned } });
  revalidatePath(`/courses/${thread.course.slug}/discussion`);
  revalidatePath(`/courses/${thread.course.slug}/discussion/${threadId}`);
}

export async function deleteThreadAction(formData: FormData) {
  const threadId = String(formData.get("threadId"));
  const thread = await db.forumThread.findUnique({ where: { id: threadId }, include: { course: true } });
  if (!thread) throw new Error("Thread not found");
  const { user, isOwner } = await assertCourseAccess(thread.courseId);
  if (thread.userId !== user.id && !isOwner) throw new Error("Not allowed");
  await db.forumThread.delete({ where: { id: threadId } });
  redirect(`/courses/${thread.course.slug}/discussion`);
}

export async function deletePostAction(formData: FormData) {
  const postId = String(formData.get("postId"));
  const post = await db.forumPost.findUnique({
    where: { id: postId },
    include: { thread: { include: { course: true } } },
  });
  if (!post) throw new Error("Post not found");
  const { user, isOwner } = await assertCourseAccess(post.thread.courseId);
  if (post.userId !== user.id && !isOwner) throw new Error("Not allowed");
  await db.forumPost.delete({ where: { id: postId } });
  revalidatePath(`/courses/${post.thread.course.slug}/discussion/${post.threadId}`);
}
