import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Pin, Trash2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/utils";
import { createPostAction, togglePinThreadAction, deleteThreadAction, deletePostAction } from "../../../forum-actions";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Discussion" };

export default async function ThreadPage({
  params,
}: {
  params: Promise<{ slug: string; threadId: string }>;
}) {
  const { slug, threadId } = await params;
  const user = await requireUser();
  const role = user.role as Role;
  const thread = await db.forumThread.findUnique({
    where: { id: threadId },
    include: {
      course: true,
      user: { select: { id: true, name: true, avatarUrl: true } },
      posts: { orderBy: { createdAt: "asc" }, include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
    },
  });
  if (!thread || thread.course.slug !== slug) notFound();

  const isOwner = thread.course.instructorId === user.id || role === "ADMIN";
  const enrolled = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: thread.courseId } },
  });
  if (!enrolled && !isOwner) redirect(`/courses/${slug}`);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/courses/${slug}/discussion`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Discussion
      </Link>

      {/* Original post */}
      <Card className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Avatar name={thread.user.name} src={thread.user.avatarUrl} size={40} />
            <div>
              <div className="flex items-center gap-2">
                {thread.pinned && <Badge tone="primary"><Pin className="size-3" /> Pinned</Badge>}
                <span className="font-medium">{thread.user.name}</span>
              </div>
              <div className="text-xs text-muted-foreground">{timeAgo(thread.createdAt)}</div>
            </div>
          </div>
          <div className="flex gap-1">
            {isOwner && (
              <form action={togglePinThreadAction}>
                <input type="hidden" name="threadId" value={thread.id} />
                <button className="grid size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-primary" title={thread.pinned ? "Unpin" : "Pin"}>
                  <Pin className="size-4" />
                </button>
              </form>
            )}
            {(isOwner || thread.user.id === user.id) && (
              <form action={deleteThreadAction}>
                <input type="hidden" name="threadId" value={thread.id} />
                <button className="grid size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-danger/10 hover:text-danger" title="Delete thread">
                  <Trash2 className="size-4" />
                </button>
              </form>
            )}
          </div>
        </div>
        <h1 className="mt-3 text-xl font-bold">{thread.title}</h1>
        {thread.body && <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/90">{thread.body}</p>}
      </Card>

      {/* Replies */}
      <h2 className="mt-6 mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {thread.posts.length} {thread.posts.length === 1 ? "reply" : "replies"}
      </h2>
      <div className="space-y-3">
        {thread.posts.map((p) => (
          <Card key={p.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Avatar name={p.user.name} src={p.user.avatarUrl} size={32} />
                <div>
                  <div className="text-sm font-medium">{p.user.name}</div>
                  <div className="text-xs text-muted-foreground">{timeAgo(p.createdAt)}</div>
                </div>
              </div>
              {(isOwner || p.user.id === user.id) && (
                <form action={deletePostAction}>
                  <input type="hidden" name="postId" value={p.id} />
                  <button className="text-muted-foreground transition hover:text-danger"><Trash2 className="size-3.5" /></button>
                </form>
              )}
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/90">{p.body}</p>
          </Card>
        ))}
      </div>

      {/* Reply form */}
      <Card className="mt-4 p-4">
        <form action={createPostAction} className="flex flex-col gap-2">
          <input type="hidden" name="threadId" value={thread.id} />
          <Textarea name="body" placeholder="Write a reply…" className="min-h-20" required />
          <Button type="submit" size="sm" className="self-start">Reply (+10 XP)</Button>
        </form>
      </Card>
    </div>
  );
}
