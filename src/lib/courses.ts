import "server-only";
import { db } from "@/lib/db";

/** Full course tree for the workspace/manage pages. */
export async function getCourseBySlug(slug: string) {
  return db.course.findUnique({
    where: { slug },
    include: {
      instructor: { select: { id: true, name: true, avatarUrl: true } },
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: {
            orderBy: { order: "asc" },
            include: { materials: { orderBy: { createdAt: "asc" } } },
          },
        },
      },
      _count: { select: { enrollments: true, quizzes: true, assignments: true } },
    },
  });
}

export type CourseWithTree = NonNullable<Awaited<ReturnType<typeof getCourseBySlug>>>;

/** Flatten lessons in order for navigation + progress math. */
export function flattenLessons(course: CourseWithTree) {
  return course.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleTitle: m.title })));
}

/** Map of completed lessonIds for a user in a course. */
export async function getCompletedLessonIds(userId: string, lessonIds: string[]) {
  if (lessonIds.length === 0) return new Set<string>();
  const rows = await db.lessonProgress.findMany({
    where: { userId, completed: true, lessonId: { in: lessonIds } },
    select: { lessonId: true },
  });
  return new Set(rows.map((r) => r.lessonId));
}

/** Recompute and persist a student's % progress for a course. Returns the new %. */
export async function recomputeProgress(userId: string, courseId: string) {
  const lessons = await db.lesson.findMany({
    where: { module: { courseId } },
    select: { id: true },
  });
  const total = lessons.length;
  const done =
    total === 0
      ? 0
      : await db.lessonProgress.count({
          where: { userId, completed: true, lessonId: { in: lessons.map((l) => l.id) } },
        });
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  await db.enrollment.updateMany({
    where: { userId, courseId },
    data: { progress: pct, completedAt: pct >= 100 ? new Date() : null },
  });
  return pct;
}

/** Published catalog with per-user enrollment flags. */
export async function getCatalog(userId: string) {
  const [courses, enrollments] = await Promise.all([
    db.course.findMany({
      where: { published: true },
      include: {
        instructor: { select: { name: true } },
        _count: { select: { enrollments: true, modules: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.enrollment.findMany({ where: { userId }, select: { courseId: true } }),
  ]);
  const enrolled = new Set(enrollments.map((e) => e.courseId));
  return courses.map((c) => ({ ...c, isEnrolled: enrolled.has(c.id) }));
}
