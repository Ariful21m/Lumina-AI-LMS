"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { awardBadge } from "@/lib/gamification";
import { notify } from "@/lib/notifications";
import { ROLES } from "@/lib/constants";

export async function setUserRoleAction(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const userId = String(formData.get("userId"));
  const role = String(formData.get("role"));
  if (!ROLES.includes(role as never)) throw new Error("Invalid role");
  if (userId === admin.id) throw new Error("You cannot change your own role");
  await db.user.update({ where: { id: userId }, data: { role } });
  revalidatePath("/admin");
}

export async function deleteUserAction(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const userId = String(formData.get("userId"));
  if (userId === admin.id) throw new Error("You cannot delete your own account");
  await db.user.delete({ where: { id: userId } });
  revalidatePath("/admin");
}

export async function adminDeleteCourseAction(formData: FormData) {
  await requireRole("ADMIN");
  await db.course.delete({ where: { id: String(formData.get("courseId")) } });
  revalidatePath("/admin");
}

/* ----------------------------- course review ------------------------------ */

export async function approveCourseAction(formData: FormData) {
  await requireRole("ADMIN");
  const courseId = String(formData.get("courseId"));
  const course = await db.course.update({
    where: { id: courseId },
    data: { reviewStatus: "APPROVED", reviewNote: null, published: true },
  });
  // Teacher gamification: a course going live earns Published Author.
  await awardBadge(course.instructorId, "published-author");
  await notify(course.instructorId, {
    type: "COURSE_APPROVED",
    title: "Course approved 🎉",
    body: `“${course.title}” is now live and visible to students.`,
    linkUrl: `/courses/${course.slug}`,
  });
  revalidatePath("/admin");
  revalidatePath("/courses");
  revalidatePath(`/courses/${course.slug}/manage`);
}

export async function rejectCourseAction(formData: FormData) {
  await requireRole("ADMIN");
  const courseId = String(formData.get("courseId"));
  const note = String(formData.get("note") || "").trim();
  const course = await db.course.update({
    where: { id: courseId },
    data: { reviewStatus: "REJECTED", published: false, reviewNote: note || "Please revise and resubmit." },
  });
  await notify(course.instructorId, {
    type: "COURSE_REJECTED",
    title: "Course needs changes",
    body: note ? `“${course.title}”: ${note}` : `“${course.title}” was sent back for changes.`,
    linkUrl: `/courses/${course.slug}/manage`,
  });
  revalidatePath("/admin");
  revalidatePath(`/courses/${course.slug}/manage`);
}
