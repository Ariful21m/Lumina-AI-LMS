import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ClipboardList, Calendar, Upload, ExternalLink, CheckCircle2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { formatDate } from "@/lib/utils";
import { submitAssignmentAction, gradeSubmissionAction } from "../../../assessment-actions";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Assignment" };

export default async function AssignmentPage({
  params,
}: {
  params: Promise<{ slug: string; assignmentId: string }>;
}) {
  const { slug, assignmentId } = await params;
  const user = await requireUser();
  const role = user.role as Role;
  const assignment = await db.assignment.findUnique({
    where: { id: assignmentId },
    include: { course: true },
  });
  if (!assignment || assignment.course.slug !== slug) notFound();

  const isOwner = assignment.course.instructorId === user.id || role === "ADMIN";
  const overdue = assignment.dueDate ? new Date(assignment.dueDate) < new Date() : false;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/courses/${slug}`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {assignment.course.title}
      </Link>

      <Card className="p-6">
        <Badge tone="accent"><ClipboardList className="size-3.5" /> Assignment</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">{assignment.title}</h1>
        <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{assignment.description}</p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><Calendar className="size-4" /> Due {formatDate(assignment.dueDate)}</span>
          <span>{assignment.maxPoints} points</span>
          {overdue && <Badge tone="danger">Past due</Badge>}
        </div>
      </Card>

      {isOwner ? (
        <InstructorView assignmentId={assignmentId} maxPoints={assignment.maxPoints} />
      ) : (
        <StudentView assignmentId={assignmentId} slug={slug} courseId={assignment.courseId} userId={user.id} />
      )}
    </div>
  );
}

async function StudentView({
  assignmentId,
  slug,
  courseId,
  userId,
}: {
  assignmentId: string;
  slug: string;
  courseId: string;
  userId: string;
}) {
  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
  if (!enrollment) redirect(`/courses/${slug}`);

  const submission = await db.submission.findUnique({
    where: { assignmentId_userId: { assignmentId, userId } },
  });

  return (
    <Card className="mt-6 p-6">
      <h2 className="font-semibold">Your submission</h2>

      {submission?.status === "GRADED" && (
        <div className="mt-3 rounded-xl bg-success/10 p-4">
          <div className="flex items-center gap-2 font-medium text-success">
            <CheckCircle2 className="size-5" /> Graded: {submission.grade} points
          </div>
          {submission.feedback && <p className="mt-1.5 text-sm text-foreground/90">{submission.feedback}</p>}
        </div>
      )}

      <form action={submitAssignmentAction} className="mt-4 flex flex-col gap-3">
        <input type="hidden" name="assignmentId" value={assignmentId} />
        <input type="hidden" name="slug" value={slug} />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="content">Answer</Label>
          <Textarea id="content" name="content" defaultValue={submission?.content ?? ""} placeholder="Write your response…" className="min-h-32" />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <Upload className="size-4" /> Attach a file (optional):
          <input type="file" name="file" className="text-xs" />
        </label>
        {submission?.fileUrl && (
          <a href={submission.fileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1.5 text-sm text-primary hover:underline">
            <ExternalLink className="size-4" /> Current attachment
          </a>
        )}
        <Button type="submit" size="sm" className="self-start">
          {submission ? "Update submission" : "Submit assignment (+30 XP)"}
        </Button>
      </form>
    </Card>
  );
}

async function InstructorView({ assignmentId, maxPoints }: { assignmentId: string; maxPoints: number }) {
  const submissions = await db.submission.findMany({
    where: { assignmentId },
    include: { user: { select: { name: true, avatarUrl: true } } },
    orderBy: { submittedAt: "desc" },
  });

  return (
    <div className="mt-6">
      <h2 className="mb-3 font-semibold">Submissions ({submissions.length})</h2>
      {submissions.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">No submissions yet.</Card>
      ) : (
        <div className="space-y-4">
          {submissions.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Avatar name={s.user.name} src={s.user.avatarUrl} size={32} />
                  <div>
                    <div className="text-sm font-medium">{s.user.name}</div>
                    <div className="text-xs text-muted-foreground">{formatDate(s.submittedAt)}</div>
                  </div>
                </div>
                <Badge tone={s.status === "GRADED" ? "success" : "warning"}>
                  {s.status === "GRADED" ? `${s.grade}/${maxPoints}` : "Needs grading"}
                </Badge>
              </div>

              {s.content && <p className="mt-3 whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm">{s.content}</p>}
              {s.fileUrl && (
                <a href={s.fileUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
                  <ExternalLink className="size-4" /> Attachment
                </a>
              )}

              <form action={gradeSubmissionAction} className="mt-3 flex flex-wrap items-end gap-2 border-t border-border pt-3">
                <input type="hidden" name="submissionId" value={s.id} />
                <div className="flex flex-col gap-1">
                  <Label className="text-xs">Grade (/{maxPoints})</Label>
                  <Input name="grade" type="number" min={0} max={maxPoints} defaultValue={s.grade ?? ""} className="h-9 w-24" />
                </div>
                <Input name="feedback" defaultValue={s.feedback ?? ""} placeholder="Feedback" className="h-9 min-w-48 flex-1" />
                <Button type="submit" size="sm">Save grade</Button>
              </form>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
