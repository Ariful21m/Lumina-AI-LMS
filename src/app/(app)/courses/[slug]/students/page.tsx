import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Users, Globe, Lock, Building2, KeyRound, Mail } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCourseBySlug } from "@/lib/courses";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/stat";
import { formatDate } from "@/lib/utils";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Students" };

export default async function RosterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();
  const role = user.role as Role;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();
  // Roster is visible only to the course's own instructor (or an admin).
  if (course.instructorId !== user.id && role !== "ADMIN") notFound();

  const enrollments = await db.enrollment.findMany({
    where: { courseId: course.id },
    include: { user: { select: { name: true, email: true, avatarUrl: true } } },
    orderBy: { enrolledAt: "desc" },
  });

  const completed = enrollments.filter((e) => e.progress >= 100).length;
  const avg = enrollments.length
    ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length)
    : 0;

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/courses/${slug}`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {course.title}
      </Link>

      <div className="flex items-center gap-2">
        <Users className="size-6 text-primary" />
        <h1 className="text-2xl font-bold tracking-tight">Students</h1>
        <Badge tone="neutral">{enrollments.length}</Badge>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Visible only to you as the instructor. {completed} completed · {avg}% average progress.
      </p>

      {/* Enrollment access summary */}
      <Card className="mt-5 p-5">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Enrollment access</h2>
        <div className="flex flex-wrap items-center gap-2">
          {course.enrollmentPolicy === "CODE" ? (
            <Badge tone="warning"><Lock className="size-3.5" /> Code required</Badge>
          ) : (
            <Badge tone="success"><Globe className="size-3.5" /> Open</Badge>
          )}
          {course.enrollmentPolicy === "CODE" && course.enrollmentCode && (
            <Badge tone="primary"><KeyRound className="size-3.5" /> Code: <span className="font-mono">{course.enrollmentCode}</span></Badge>
          )}
          {course.allowedDomain && (
            <Badge tone="accent"><Building2 className="size-3.5" /> @{course.allowedDomain} only</Badge>
          )}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Change these in <Link href={`/courses/${slug}/manage`} className="text-primary hover:underline">Manage</Link>.
        </p>
      </Card>

      {/* Roster */}
      {enrollments.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={<Users className="size-6" />} title="No students enrolled yet" description="Share your course (and code, if set) to get students in." />
        </div>
      ) : (
        <Card className="mt-6 overflow-hidden">
          <div className="hidden grid-cols-[1.6fr_1.6fr_0.8fr_1.2fr_0.8fr] gap-3 border-b border-border bg-muted/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:grid">
            <span>Student</span>
            <span>Email</span>
            <span>Student ID</span>
            <span>Progress</span>
            <span>Joined</span>
          </div>
          <ul className="divide-y divide-border">
            {enrollments.map((e) => (
              <li key={e.id} className="grid grid-cols-1 gap-3 px-5 py-3.5 sm:grid-cols-[1.6fr_1.6fr_0.8fr_1.2fr_0.8fr] sm:items-center">
                <div className="flex items-center gap-2.5">
                  <Avatar name={e.user.name} src={e.user.avatarUrl} size={34} />
                  <span className="font-medium">{e.user.name}</span>
                </div>
                <a href={`mailto:${e.user.email}`} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
                  <Mail className="size-3.5 sm:hidden" /> {e.user.email}
                </a>
                <span className="text-sm text-muted-foreground">{e.note || "—"}</span>
                <div className="flex items-center gap-2">
                  <Progress value={e.progress} className="w-20" />
                  <span className="text-xs text-muted-foreground">{Math.round(e.progress)}%</span>
                </div>
                <span className="text-xs text-muted-foreground">{formatDate(e.enrolledAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
