import Link from "next/link";
import { BookOpen, Users, Layers, ArrowRight, Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function CourseCard({
  course,
}: {
  course: {
    slug: string;
    title: string;
    description: string;
    category: string;
    level: string;
    coverColor: string;
    published?: boolean;
    isEnrolled?: boolean;
    enrollmentPolicy?: string;
    allowedDomain?: string | null;
    instructor?: { name: string };
    _count?: { enrollments?: number; modules?: number };
  };
}) {
  const restricted = course.enrollmentPolicy === "CODE" || !!course.allowedDomain;
  return (
    <Link href={`/courses/${course.slug}`} className="group block">
      <Card className="h-full overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
        <div className="relative h-24" style={{ background: course.coverColor }}>
          <div className="absolute inset-0 opacity-25 [background:radial-gradient(12rem_12rem_at_80%_-20%,white,transparent_60%)]" />
          <BookOpen className="absolute bottom-3 left-4 size-7 text-white/90" />
          <div className="absolute right-3 top-3 flex gap-1.5">
            {course.isEnrolled && <Badge tone="success">Enrolled</Badge>}
            {course.published === false && <Badge tone="warning">Draft</Badge>}
            {!course.isEnrolled && restricted && (
              <Badge tone="neutral"><Lock className="size-3" /> Code</Badge>
            )}
          </div>
        </div>
        <div className="p-5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{course.category}</span>·<span>{course.level}</span>
          </div>
          <h3 className="mt-1 line-clamp-1 font-semibold">{course.title}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{course.description}</p>
          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-3">
              {course._count?.modules != null && (
                <span className="inline-flex items-center gap-1"><Layers className="size-3.5" /> {course._count.modules}</span>
              )}
              {course._count?.enrollments != null && (
                <span className="inline-flex items-center gap-1"><Users className="size-3.5" /> {course._count.enrollments}</span>
              )}
            </span>
            <ArrowRight className="size-4 transition group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>
        </div>
      </Card>
    </Link>
  );
}
