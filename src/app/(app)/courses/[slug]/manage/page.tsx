import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus, Trash2, Eye, Layers, Upload, FileQuestion, ClipboardList, Pencil, Users, Send, AlertTriangle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCourseBySlug } from "@/lib/courses";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { AccessSettings } from "@/components/access-settings";
import { MATERIAL_TYPES, COURSE_LEVELS, REVIEW_LABEL, type Role, type ReviewStatus } from "@/lib/constants";
import {
  updateCourseAction,
  submitForReviewAction,
  deleteCourseAction,
  addModuleAction,
  deleteModuleAction,
  addLessonAction,
  deleteLessonAction,
  addMaterialAction,
  deleteMaterialAction,
} from "../../actions";
import {
  createQuizAction,
  deleteQuizAction,
  createAssignmentAction,
  deleteAssignmentAction,
} from "../../assessment-actions";

export const metadata: Metadata = { title: "Manage course" };

export default async function ManagePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();
  const role = user.role as Role;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();
  if (course.instructorId !== user.id && role !== "ADMIN") notFound();

  const [quizzes, assignments] = await Promise.all([
    db.quiz.findMany({
      where: { courseId: course.id },
      include: { _count: { select: { questions: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.assignment.findMany({ where: { courseId: course.id }, orderBy: { createdAt: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/courses/${slug}`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to course
      </Link>

      {(() => {
        const status = course.reviewStatus as ReviewStatus;
        const tone = status === "APPROVED" ? "success" : status === "PENDING" ? "primary" : status === "REJECTED" ? "danger" : "warning";
        const canSubmit = status === "DRAFT" || status === "REJECTED";
        return (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">Manage course</h1>
                <Badge tone={tone}>{REVIEW_LABEL[status]}</Badge>
              </div>
              <div className="flex gap-2">
                <Link href={`/courses/${slug}/students`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <Users className="size-4" /> Students
                </Link>
                <Link href={`/courses/${slug}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <Eye className="size-4" /> View
                </Link>
                {canSubmit ? (
                  <form action={submitForReviewAction}>
                    <input type="hidden" name="courseId" value={course.id} />
                    <Button type="submit" size="sm" variant="primary">
                      <Send className="size-4" /> Submit for review
                    </Button>
                  </form>
                ) : status === "PENDING" ? (
                  <Button size="sm" variant="outline" disabled>Awaiting admin</Button>
                ) : (
                  <Badge tone="success">Live</Badge>
                )}
              </div>
            </div>

            {status === "REJECTED" && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" />
                <div>
                  <span className="font-medium text-danger">Changes requested by admin:</span>{" "}
                  <span className="text-muted-foreground">{course.reviewNote || "Please revise and resubmit."}</span>
                </div>
              </div>
            )}
            {status === "PENDING" && (
              <p className="mt-3 text-sm text-muted-foreground">
                Submitted — an admin will review this course shortly. You&apos;ll get a notification on a decision.
              </p>
            )}
          </>
        );
      })()}

      {/* Course details */}
      <Card className="mt-6 p-6">
        <h2 className="mb-4 font-semibold">Course details</h2>
        <form action={updateCourseAction} className="flex flex-col gap-4">
          <input type="hidden" name="courseId" value={course.id} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" defaultValue={course.title} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" defaultValue={course.description} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="category">Category</Label>
              <Input id="category" name="category" defaultValue={course.category} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="level">Level</Label>
              <select id="level" name="level" defaultValue={course.level} className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30">
                {COURSE_LEVELS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="coverColor">Color</Label>
              <input id="coverColor" type="color" name="coverColor" defaultValue={course.coverColor} className="h-10 w-full cursor-pointer rounded-xl border border-input bg-card px-1" />
            </div>
          </div>
          <AccessSettings
            defaultPolicy={course.enrollmentPolicy}
            defaultCode={course.enrollmentCode ?? ""}
            defaultDomain={course.allowedDomain ?? ""}
          />

          <Button type="submit" size="sm" className="self-start">Save details</Button>
        </form>
      </Card>

      {/* Curriculum builder */}
      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Curriculum</h2>
      </div>

      <div className="mt-3 space-y-4">
        {course.modules.map((m) => (
          <Card key={m.id} className="overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
              <div className="flex items-center gap-2 font-semibold">
                <Layers className="size-4 text-primary" /> {m.title}
              </div>
              <form action={deleteModuleAction}>
                <input type="hidden" name="courseId" value={course.id} />
                <input type="hidden" name="moduleId" value={m.id} />
                <button className="text-muted-foreground transition hover:text-danger" title="Delete module">
                  <Trash2 className="size-4" />
                </button>
              </form>
            </div>

            <div className="space-y-3 p-4">
              {m.lessons.map((l) => (
                <details key={l.id} className="rounded-xl border border-border">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium">
                    <span>{l.title}</span>
                    <span className="flex items-center gap-3 text-xs font-normal text-muted-foreground">
                      {l.materials.length} materials
                    </span>
                  </summary>
                  <div className="space-y-3 border-t border-border p-4">
                    {/* Materials */}
                    {l.materials.length > 0 && (
                      <ul className="space-y-1.5">
                        {l.materials.map((mat) => (
                          <li key={mat.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-1.5 text-sm">
                            <span className="flex items-center gap-2">
                              <Badge tone="neutral">{mat.type}</Badge> {mat.title}
                            </span>
                            <form action={deleteMaterialAction}>
                              <input type="hidden" name="courseId" value={course.id} />
                              <input type="hidden" name="materialId" value={mat.id} />
                              <button className="text-muted-foreground transition hover:text-danger"><Trash2 className="size-3.5" /></button>
                            </form>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Add material */}
                    <form action={addMaterialAction} className="grid gap-2 rounded-xl border border-dashed border-border p-3">
                      <input type="hidden" name="courseId" value={course.id} />
                      <input type="hidden" name="lessonId" value={l.id} />
                      <div className="grid gap-2 sm:grid-cols-[1fr_8rem]">
                        <Input name="title" placeholder="Material title" required />
                        <select name="type" className="h-10 rounded-xl border border-input bg-card px-2 text-sm">
                          {MATERIAL_TYPES.map((t) => <option key={t}>{t}</option>)}
                        </select>
                      </div>
                      <Input name="url" placeholder="URL (YouTube, PDF link, etc.) — optional" />
                      <Textarea name="text" placeholder="Notes / transcript text (used by the AI tutor) — optional" className="min-h-16" />
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Upload className="size-3.5" /> or upload a file:
                        <input type="file" name="file" className="text-xs" />
                      </label>
                      <Button type="submit" size="sm" variant="outline" className="justify-self-start">
                        <Plus className="size-4" /> Add material
                      </Button>
                    </form>

                    <form action={deleteLessonAction}>
                      <input type="hidden" name="courseId" value={course.id} />
                      <input type="hidden" name="lessonId" value={l.id} />
                      <button className="text-xs text-muted-foreground transition hover:text-danger">Delete lesson</button>
                    </form>
                  </div>
                </details>
              ))}

              {/* Add lesson */}
              <form action={addLessonAction} className="grid gap-2 rounded-xl border border-dashed border-border p-3 sm:grid-cols-[1fr_auto]">
                <input type="hidden" name="courseId" value={course.id} />
                <input type="hidden" name="moduleId" value={m.id} />
                <Input name="title" placeholder="New lesson title" required />
                <Button type="submit" size="sm" variant="outline"><Plus className="size-4" /> Add lesson</Button>
              </form>
            </div>
          </Card>
        ))}

        {/* Add module */}
        <form action={addModuleAction} className="flex gap-2 rounded-xl border border-dashed border-border p-3">
          <input type="hidden" name="courseId" value={course.id} />
          <Input name="title" placeholder="New module title (e.g. Getting Started)" required />
          <Button type="submit" size="sm"><Plus className="size-4" /> Add module</Button>
        </form>
      </div>

      {/* Quizzes */}
      <div className="mt-10">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <FileQuestion className="size-5 text-primary" /> Quizzes
        </h2>
        <div className="mt-3 space-y-2">
          {quizzes.map((q) => (
            <Card key={q.id} className="flex items-center justify-between p-4">
              <div>
                <div className="flex items-center gap-2 font-medium">
                  {q.title}
                  <Badge tone={q.published ? "success" : "warning"}>{q.published ? "Published" : "Draft"}</Badge>
                </div>
                <div className="text-xs text-muted-foreground">{q._count.questions} questions</div>
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/courses/${slug}/quizzes/${q.id}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <Pencil className="size-4" /> Edit
                </Link>
                <form action={deleteQuizAction}>
                  <input type="hidden" name="quizId" value={q.id} />
                  <button className="grid size-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-danger/10 hover:text-danger"><Trash2 className="size-4" /></button>
                </form>
              </div>
            </Card>
          ))}
          <form action={createQuizAction} className="grid gap-2 rounded-xl border border-dashed border-border p-3 sm:grid-cols-[1fr_1fr_auto]">
            <input type="hidden" name="courseId" value={course.id} />
            <Input name="title" placeholder="New quiz title" required />
            <Input name="description" placeholder="Short description (optional)" />
            <Button type="submit" size="sm"><Plus className="size-4" /> Create quiz</Button>
          </form>
        </div>
      </div>

      {/* Assignments */}
      <div className="mt-10">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ClipboardList className="size-5 text-accent" /> Assignments
        </h2>
        <div className="mt-3 space-y-2">
          {assignments.map((a) => (
            <Card key={a.id} className="flex items-center justify-between p-4">
              <div>
                <Link href={`/courses/${slug}/assignments/${a.id}`} className="font-medium hover:text-primary">{a.title}</Link>
                <div className="text-xs text-muted-foreground">{a.maxPoints} points</div>
              </div>
              <form action={deleteAssignmentAction}>
                <input type="hidden" name="assignmentId" value={a.id} />
                <button className="grid size-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-danger/10 hover:text-danger"><Trash2 className="size-4" /></button>
              </form>
            </Card>
          ))}
          <form action={createAssignmentAction} className="grid gap-2 rounded-xl border border-dashed border-border p-3">
            <input type="hidden" name="courseId" value={course.id} />
            <div className="grid gap-2 sm:grid-cols-2">
              <Input name="title" placeholder="New assignment title" required />
              <Input name="maxPoints" type="number" min={1} defaultValue={100} placeholder="Max points" />
            </div>
            <Textarea name="description" placeholder="Instructions" className="min-h-16" />
            <div className="flex flex-wrap items-center gap-2">
              <Label className="text-xs text-muted-foreground">Due date:</Label>
              <Input name="dueDate" type="date" className="h-9 w-44" />
              <Button type="submit" size="sm" className="ml-auto"><Plus className="size-4" /> Create assignment</Button>
            </div>
          </form>
        </div>
      </div>

      {/* Danger zone */}
      <Card className="mt-10 border-danger/30 p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-danger">Delete course</h3>
            <p className="text-sm text-muted-foreground">This permanently removes the course and all its content.</p>
          </div>
          <form action={deleteCourseAction}>
            <input type="hidden" name="courseId" value={course.id} />
            <Button type="submit" size="sm" variant="danger"><Trash2 className="size-4" /> Delete</Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
