"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import path from "node:path";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { recomputeProgress } from "@/lib/courses";
import { awardXp, awardBadge, issueCertificate } from "@/lib/gamification";
import { notifyAdmins } from "@/lib/notifications";
import { XP } from "@/lib/constants";
import { slugify, genCode, normalizeDomain, emailMatchesDomain } from "@/lib/utils";
import { saveUpload } from "@/lib/uploads";

async function requireCourseOwner(courseId: string) {
  const user = await requireUser();
  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) throw new Error("Course not found");
  if (course.instructorId !== user.id && user.role !== "ADMIN") throw new Error("Not allowed");
  return { user, course };
}

/* ----------------------------- student actions ---------------------------- */

export type EnrollState = { error?: string } | null;

export async function enrollAction(_prev: EnrollState, formData: FormData): Promise<EnrollState> {
  const user = await requireUser();
  const courseId = String(formData.get("courseId"));
  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) return { error: "Course not found" };

  const existing = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId } },
  });

  if (!existing) {
    // Institution restriction
    if (course.allowedDomain && !emailMatchesDomain(user.email, course.allowedDomain)) {
      return { error: `This course is open only to ${course.allowedDomain} accounts.` };
    }
    // Code restriction
    if (course.enrollmentPolicy === "CODE") {
      const code = String(formData.get("code") || "").trim().toUpperCase();
      if (!code) return { error: "An enrollment code is required to join." };
      if (!course.enrollmentCode || code !== course.enrollmentCode.toUpperCase()) {
        return { error: "That enrollment code isn't correct." };
      }
    }
    await db.enrollment.create({
      data: { userId: user.id, courseId, note: String(formData.get("note") || "").trim() },
    });
  }

  revalidatePath("/courses");
  revalidatePath("/dashboard");
  redirect(`/courses/${course.slug}`);
}

export async function completeLessonAction(formData: FormData) {
  const user = await requireUser();
  const lessonId = String(formData.get("lessonId"));
  const courseId = String(formData.get("courseId"));
  const slug = String(formData.get("slug"));

  const already = await db.lessonProgress.findUnique({
    where: { userId_lessonId: { userId: user.id, lessonId } },
  });
  if (!already?.completed) {
    await db.lessonProgress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId } },
      update: { completed: true, completedAt: new Date() },
      create: { userId: user.id, lessonId, completed: true, completedAt: new Date() },
    });
    await awardXp(user.id, XP.LESSON_COMPLETE, "Completed a lesson");
    await awardBadge(user.id, "first-steps");
    const pct = await recomputeProgress(user.id, courseId);
    if (pct >= 100) await issueCertificate(user.id, courseId);
  }
  revalidatePath(`/courses/${slug}`);
  revalidatePath("/dashboard");
}

/* ---------------------------- instructor actions -------------------------- */

export async function createCourseAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "INSTRUCTOR" && user.role !== "ADMIN") throw new Error("Not allowed");

  const title = String(formData.get("title") || "").trim();
  if (title.length < 3) throw new Error("Title too short");
  const description = String(formData.get("description") || "").trim();
  const category = String(formData.get("category") || "General");
  const level = String(formData.get("level") || "Beginner");
  const coverColor = String(formData.get("coverColor") || "#6366f1");

  const policy = String(formData.get("enrollmentPolicy")) === "CODE" ? "CODE" : "OPEN";
  const domainRaw = String(formData.get("allowedDomain") || "").trim();
  const allowedDomain = domainRaw ? normalizeDomain(domainRaw) : null;
  let enrollmentCode: string | null = null;
  if (policy === "CODE") {
    const provided = String(formData.get("enrollmentCode") || "").trim().toUpperCase();
    enrollmentCode = provided || genCode();
  }

  let slug = slugify(title) || "course";
  if (await db.course.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  await db.course.create({
    data: {
      title, description, category, level, coverColor, slug,
      enrollmentPolicy: policy, enrollmentCode, allowedDomain,
      instructorId: user.id,
    },
  });
  // Teacher gamification: building a course earns the Course Creator badge.
  await awardBadge(user.id, "course-creator");
  revalidatePath("/courses");
  redirect(`/courses/${slug}/manage`);
}

export async function updateCourseAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { course } = await requireCourseOwner(courseId);

  const policy = String(formData.get("enrollmentPolicy")) === "CODE" ? "CODE" : "OPEN";
  const domainRaw = String(formData.get("allowedDomain") || "").trim();
  const allowedDomain = domainRaw ? normalizeDomain(domainRaw) : null;
  let enrollmentCode: string | null = null;
  if (policy === "CODE") {
    const provided = String(formData.get("enrollmentCode") || "").trim().toUpperCase();
    enrollmentCode = provided || course.enrollmentCode || genCode();
  }

  await db.course.update({
    where: { id: courseId },
    data: {
      title: String(formData.get("title") || course.title).trim(),
      description: String(formData.get("description") || "").trim(),
      category: String(formData.get("category") || course.category),
      level: String(formData.get("level") || course.level),
      coverColor: String(formData.get("coverColor") || course.coverColor),
      enrollmentPolicy: policy,
      enrollmentCode,
      allowedDomain,
    },
  });
  revalidatePath(`/courses/${course.slug}`);
  revalidatePath(`/courses/${course.slug}/manage`);
}

/**
 * Instructor submits a course for admin review. Courses are only visible to
 * students once an admin approves them — instructors can't self-publish.
 */
export async function submitForReviewAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { user, course } = await requireCourseOwner(courseId);
  if (course.reviewStatus === "PENDING" || course.reviewStatus === "APPROVED") {
    return; // nothing to do
  }
  await db.course.update({
    where: { id: courseId },
    data: { reviewStatus: "PENDING", reviewNote: null },
  });
  await notifyAdmins({
    type: "COURSE_SUBMITTED",
    title: "Course submitted for review",
    body: `${user.name} submitted “${course.title}” for approval.`,
    linkUrl: "/admin#reviews",
  });
  revalidatePath(`/courses/${course.slug}/manage`);
  revalidatePath("/admin");
}

export async function deleteCourseAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  await requireCourseOwner(courseId);
  await db.course.delete({ where: { id: courseId } });
  revalidatePath("/courses");
  redirect("/courses");
}

export async function addModuleAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { course } = await requireCourseOwner(courseId);
  const count = await db.module.count({ where: { courseId } });
  await db.module.create({
    data: { courseId, title: String(formData.get("title") || "New module"), order: count },
  });
  revalidatePath(`/courses/${course.slug}/manage`);
}

export async function deleteModuleAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { course } = await requireCourseOwner(courseId);
  await db.module.delete({ where: { id: String(formData.get("moduleId")) } });
  revalidatePath(`/courses/${course.slug}/manage`);
}

export async function addLessonAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { course } = await requireCourseOwner(courseId);
  const moduleId = String(formData.get("moduleId"));
  const count = await db.lesson.count({ where: { moduleId } });
  await db.lesson.create({
    data: {
      moduleId,
      title: String(formData.get("title") || "New lesson"),
      content: String(formData.get("content") || ""),
      order: count,
    },
  });
  revalidatePath(`/courses/${course.slug}/manage`);
}

export async function deleteLessonAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { course } = await requireCourseOwner(courseId);
  await db.lesson.delete({ where: { id: String(formData.get("lessonId")) } });
  revalidatePath(`/courses/${course.slug}/manage`);
}

const VIDEO_EXT = [".mp4", ".webm", ".mov", ".m4v"];
const PDF_EXT = [".pdf"];

export async function addMaterialAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { course } = await requireCourseOwner(courseId);
  const lessonId = String(formData.get("lessonId"));
  const title = String(formData.get("title") || "Untitled");
  let type = String(formData.get("type") || "NOTE");
  let url: string | null = (String(formData.get("url") || "").trim()) || null;
  const text = String(formData.get("text") || "").trim();

  // Optional file upload → /public/uploads (disabled on serverless hosts, see lib/uploads)
  const file = formData.get("file");
  if (file instanceof File && file.size > 0) {
    const ext = path.extname(file.name).toLowerCase();
    url = await saveUpload(file);
    if (VIDEO_EXT.includes(ext)) type = "VIDEO";
    else if (PDF_EXT.includes(ext)) type = "PDF";
    else if (type === "NOTE") type = "DOC";
  }

  await db.material.create({
    data: { lessonId, title, type, url, textContent: text },
  });
  // Materials changed → drop the course's vector index so it rebuilds for RAG.
  await db.embedding.deleteMany({ where: { courseId } });
  revalidatePath(`/courses/${course.slug}/manage`);
  revalidatePath(`/courses/${course.slug}`);
}

export async function deleteMaterialAction(formData: FormData) {
  const courseId = String(formData.get("courseId"));
  const { course } = await requireCourseOwner(courseId);
  await db.material.delete({ where: { id: String(formData.get("materialId")) } });
  await db.embedding.deleteMany({ where: { courseId } });
  revalidatePath(`/courses/${course.slug}/manage`);
}
