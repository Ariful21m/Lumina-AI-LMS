import type { Metadata } from "next";
import Link from "next/link";
import { Users, BookOpen, GraduationCap, Trash2, ShieldCheck, ClipboardCheck, Check, X } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stat } from "@/components/ui/stat";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROLES, REVIEW_LABEL, type ReviewStatus } from "@/lib/constants";
import {
  setUserRoleAction,
  deleteUserAction,
  adminDeleteCourseAction,
  approveCourseAction,
  rejectCourseAction,
} from "./actions";

const REVIEW_TONE: Record<ReviewStatus, "neutral" | "primary" | "success" | "warning" | "danger"> = {
  DRAFT: "warning",
  PENDING: "primary",
  APPROVED: "success",
  REJECTED: "danger",
};

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const admin = await requireRole("ADMIN");
  const [users, courses, totalEnrollments] = await Promise.all([
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { enrollments: true, coursesOwned: true } } },
    }),
    db.course.findMany({
      orderBy: { createdAt: "desc" },
      include: { instructor: { select: { name: true } }, _count: { select: { enrollments: true } } },
    }),
    db.enrollment.count(),
  ]);

  const counts = {
    students: users.filter((u) => u.role === "STUDENT").length,
    instructors: users.filter((u) => u.role === "INSTRUCTOR").length,
  };
  const pending = courses.filter((c) => c.reviewStatus === "PENDING");

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Admin panel" description="Manage users, roles, and courses across Lumina." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total users" value={users.length} icon={<Users className="size-4" />} hint={`${counts.students} students · ${counts.instructors} instructors`} />
        <Stat label="Courses" value={courses.length} icon={<BookOpen className="size-4" />} />
        <Stat label="Pending review" value={pending.length} icon={<ClipboardCheck className="size-4" />} />
        <Stat label="Enrollments" value={totalEnrollments} icon={<GraduationCap className="size-4" />} />
      </div>

      {/* Course review queue */}
      <Card id="reviews" className="mt-8 overflow-hidden scroll-mt-20">
        <div className="flex items-center gap-2 border-b border-border p-5 font-semibold">
          <ClipboardCheck className="size-4 text-primary" /> Course review queue
          {pending.length > 0 && <Badge tone="primary">{pending.length}</Badge>}
        </div>
        {pending.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">No courses are waiting for review.</div>
        ) : (
          <div className="divide-y divide-border">
            {pending.map((c) => (
              <div key={c.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg text-white" style={{ background: c.coverColor }}>
                    <BookOpen className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <Link href={`/courses/${c.slug}`} className="font-medium hover:text-primary">{c.title}</Link>
                    <div className="text-sm text-muted-foreground">by {c.instructor.name}</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <form action={rejectCourseAction} className="flex items-center gap-1.5">
                    <input type="hidden" name="courseId" value={c.id} />
                    <Input name="note" placeholder="Reason (optional)" className="h-9 w-44" />
                    <Button type="submit" size="sm" variant="outline"><X className="size-4" /> Reject</Button>
                  </form>
                  <form action={approveCourseAction}>
                    <input type="hidden" name="courseId" value={c.id} />
                    <Button type="submit" size="sm" variant="primary"><Check className="size-4" /> Approve</Button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Users */}
      <Card className="mt-8 overflow-hidden">
        <div className="border-b border-border p-5 font-semibold">Users</div>
        <div className="divide-y divide-border">
          {users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center gap-3 p-4">
              <Avatar name={u.name} src={u.avatarUrl} size={38} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-medium">
                  {u.name}
                  {u.id === admin.id && <Badge tone="primary">You</Badge>}
                </div>
                <div className="text-sm text-muted-foreground">{u.email}</div>
              </div>
              <div className="text-xs text-muted-foreground">
                {u._count.coursesOwned} taught · {u._count.enrollments} enrolled
              </div>

              <form action={setUserRoleAction} className="flex items-center gap-1.5">
                <input type="hidden" name="userId" value={u.id} />
                <select
                  name="role"
                  defaultValue={u.role}
                  disabled={u.id === admin.id}
                  className="h-9 rounded-lg border border-input bg-card px-2 text-sm disabled:opacity-50"
                >
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <Button type="submit" size="sm" variant="outline" disabled={u.id === admin.id}>Save</Button>
              </form>

              <form action={deleteUserAction}>
                <input type="hidden" name="userId" value={u.id} />
                <button
                  disabled={u.id === admin.id}
                  className="grid size-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-danger/10 hover:text-danger disabled:opacity-30"
                  title="Delete user"
                >
                  <Trash2 className="size-4" />
                </button>
              </form>
            </div>
          ))}
        </div>
      </Card>

      {/* Courses */}
      <Card className="mt-8 overflow-hidden">
        <div className="border-b border-border p-5 font-semibold">All courses</div>
        <div className="divide-y divide-border">
          {courses.map((c) => (
            <div key={c.id} className="flex items-center gap-3 p-4">
              <span className="grid size-9 place-items-center rounded-lg text-white" style={{ background: c.coverColor }}>
                <BookOpen className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/courses/${c.slug}`} className="font-medium hover:text-primary">{c.title}</Link>
                <div className="text-sm text-muted-foreground">
                  by {c.instructor.name} · {c._count.enrollments} students
                </div>
              </div>
              <Badge tone={REVIEW_TONE[c.reviewStatus as ReviewStatus]}>{REVIEW_LABEL[c.reviewStatus as ReviewStatus]}</Badge>
              <form action={adminDeleteCourseAction}>
                <input type="hidden" name="courseId" value={c.id} />
                <button className="grid size-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-danger/10 hover:text-danger" title="Delete course">
                  <Trash2 className="size-4" />
                </button>
              </form>
            </div>
          ))}
          {courses.length === 0 && <div className="p-6 text-center text-sm text-muted-foreground">No courses yet.</div>}
        </div>
      </Card>
    </div>
  );
}
