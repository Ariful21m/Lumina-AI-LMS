import type { Metadata } from "next";
import Link from "next/link";
import { Plus, BookOpen } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCatalog } from "@/lib/courses";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { CourseCard } from "@/components/course-card";
import { EmptyState } from "@/components/ui/stat";
import { buttonVariants } from "@/components/ui/button";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Courses" };

export default async function CoursesPage() {
  const user = await requireUser();
  const role = user.role as Role;
  const canTeach = role === "INSTRUCTOR" || role === "ADMIN";

  const catalog = await getCatalog(user.id);
  const myCourses = canTeach
    ? await db.course.findMany({
        where: { instructorId: user.id },
        include: { instructor: { select: { name: true } }, _count: { select: { enrollments: true, modules: true } } },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Courses" description="Browse the catalog and continue your learning.">
        {canTeach && (
          <Link href="/courses/new" className={buttonVariants({ size: "sm" })}>
            <Plus className="size-4" /> New course
          </Link>
        )}
      </PageHeader>

      {canTeach && (
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Courses you teach
          </h2>
          {myCourses.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="size-6" />}
              title="No courses yet"
              description="Create your first course and start adding lessons and materials."
              action={<Link href="/courses/new" className={buttonVariants({ size: "sm" })}>Create a course</Link>}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myCourses.map((c) => (
                <CourseCard key={c.id} course={c} />
              ))}
            </div>
          )}
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          {canTeach ? "All published courses" : "Available courses"}
        </h2>
        {catalog.length === 0 ? (
          <EmptyState icon={<BookOpen className="size-6" />} title="No published courses yet" description="Check back soon." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
