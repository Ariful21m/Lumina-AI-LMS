import type { Metadata } from "next";
import Link from "next/link";
import { MessagesSquare } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/ui/stat";
import { buttonVariants } from "@/components/ui/button";
import { TutorChat } from "@/components/tutor-chat";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "AI Tutor" };

export default async function TutorPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>;
}) {
  const { course: courseParam } = await searchParams;
  const user = await requireUser();
  const role = user.role as Role;

  const enrollments = await db.enrollment.findMany({
    where: { userId: user.id },
    include: { course: { select: { id: true, title: true, coverColor: true } } },
  });
  const owned =
    role === "INSTRUCTOR" || role === "ADMIN"
      ? await db.course.findMany({ where: { instructorId: user.id }, select: { id: true, title: true, coverColor: true } })
      : [];

  const map = new Map<string, { id: string; title: string; coverColor: string }>();
  enrollments.forEach((e) => map.set(e.course.id, e.course));
  owned.forEach((c) => map.set(c.id, c));
  const courses = [...map.values()];

  if (courses.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="AI Tutor" description="A tutor that answers from your course materials." />
        <EmptyState
          icon={<MessagesSquare className="size-6" />}
          title="No courses yet"
          description="Enroll in a course and the AI tutor will answer questions using its materials."
          action={<Link href="/courses" className={buttonVariants({ size: "sm" })}>Browse courses</Link>}
        />
      </div>
    );
  }

  const selected = (courseParam && map.has(courseParam) ? courseParam : courses[0].id) as string;
  const selectedCourse = map.get(selected)!;

  const session = await db.chatSession.findFirst({ where: { userId: user.id, courseId: selected } });
  const messages = session
    ? await db.chatMessage.findMany({ where: { sessionId: session.id }, orderBy: { createdAt: "asc" } })
    : [];
  const initial = messages.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
    sources: JSON.parse(m.sources || "[]") as string[],
  }));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="AI Tutor" description="Ask questions and get answers grounded in your course materials." />

      {/* Course selector */}
      <div className="mb-4 flex flex-wrap gap-2">
        {courses.map((c) => (
          <Link
            key={c.id}
            href={`/tutor?course=${c.id}`}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition",
              c.id === selected ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            <span className="size-2.5 rounded-full" style={{ background: c.coverColor }} />
            {c.title}
          </Link>
        ))}
      </div>

      <TutorChat
        key={selected}
        courseId={selected}
        courseTitle={selectedCourse.title}
        userName={user.name}
        initial={initial}
      />
    </div>
  );
}
