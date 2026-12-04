import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, MessageSquare, Pin, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/utils";
import { createThreadAction } from "../../forum-actions";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Discussion" };

export default async function DiscussionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();
  const role = user.role as Role;
  const course = await db.course.findUnique({ where: { slug } });
  if (!course) notFound();

  const isOwner = course.instructorId === user.id || role === "ADMIN";
  const enrolled = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });
  if (!enrolled && !isOwner) redirect(`/courses/${slug}`);

  const threads = await db.forumThread.findMany({
    where: { courseId: course.id },
    include: { user: { select: { name: true, avatarUrl: true } }, _count: { select: { posts: true } } },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
  });

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/courses/${slug}`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {course.title}
      </Link>
      <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
        <MessageSquare className="size-6 text-primary" /> Discussion
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">Ask questions and help your classmates.</p>

      {/* New thread */}
      <Card className="mt-5 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><Plus className="size-4" /> Start a discussion</h2>
        <form action={createThreadAction} className="mt-3 flex flex-col gap-3">
          <input type="hidden" name="courseId" value={course.id} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" placeholder="What's your question?" required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="body">Details</Label>
            <Textarea id="body" name="body" placeholder="Add more context…" className="min-h-20" />
          </div>
          <Button type="submit" size="sm" className="self-start">Post discussion (+10 XP)</Button>
        </form>
      </Card>

      {/* Threads */}
      <div className="mt-6 space-y-3">
        {threads.length === 0 && (
          <Card className="p-8 text-center text-sm text-muted-foreground">No discussions yet — start the first one!</Card>
        )}
        {threads.map((t) => (
          <Link key={t.id} href={`/courses/${slug}/discussion/${t.id}`}>
            <Card className="flex items-center gap-3 p-4 transition hover:shadow-md">
              <Avatar name={t.user.name} src={t.user.avatarUrl} size={38} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {t.pinned && <Pin className="size-3.5 text-primary" />}
                  <span className="truncate font-medium">{t.title}</span>
                </div>
                <div className="text-xs text-muted-foreground">{t.user.name} · {timeAgo(t.createdAt)}</div>
              </div>
              <Badge tone="neutral">{t._count.posts} {t._count.posts === 1 ? "reply" : "replies"}</Badge>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
