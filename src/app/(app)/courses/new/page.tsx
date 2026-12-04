import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AccessSettings } from "@/components/access-settings";
import { COURSE_LEVELS } from "@/lib/constants";
import { createCourseAction } from "../actions";

export const metadata: Metadata = { title: "New course" };

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#0ea5e9", "#ef4444"];

export default async function NewCoursePage() {
  await requireRole("INSTRUCTOR", "ADMIN");

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/courses" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Courses
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">Create a course</h1>
      <p className="mt-1 text-sm text-muted-foreground">You can add modules, lessons, and materials next.</p>

      <Card className="mt-6 p-6">
        <form action={createCourseAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" placeholder="e.g. Introduction to Databases" required />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" placeholder="What will students learn?" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="category">Category</Label>
              <Input id="category" name="category" placeholder="Computer Science" defaultValue="General" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="level">Level</Label>
              <select
                id="level"
                name="level"
                className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
              >
                {COURSE_LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Cover color</Label>
            <div className="flex flex-wrap items-center gap-2">
              {COLORS.map((c, i) => (
                <label key={c} className="cursor-pointer">
                  <input type="radio" name="coverColor" value={c} defaultChecked={i === 0} className="peer sr-only" />
                  <span
                    className="block size-8 rounded-lg ring-offset-2 ring-offset-background transition peer-checked:ring-2 peer-checked:ring-ring"
                    style={{ background: c }}
                  />
                </label>
              ))}
            </div>
          </div>

          <AccessSettings />

          <Button type="submit" size="lg" className="mt-2 self-start">Create course</Button>
        </form>
      </Card>
    </div>
  );
}
