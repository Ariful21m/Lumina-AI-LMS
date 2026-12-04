import type { Metadata } from "next";
import Link from "next/link";
import { Award, ExternalLink } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/stat";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  const user = await requireUser();
  const certs = await db.certificate.findMany({
    where: { userId: user.id },
    include: { course: { select: { title: true, coverColor: true, slug: true } } },
    orderBy: { issuedAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Certificates" description="Your completed courses, certified." />

      {certs.length === 0 ? (
        <EmptyState
          icon={<Award className="size-6" />}
          title="No certificates yet"
          description="Complete all lessons in a course to earn a verifiable certificate."
          action={<Link href="/courses" className={buttonVariants({ size: "sm" })}>Browse courses</Link>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {certs.map((c) => (
            <Card key={c.id} className="overflow-hidden">
              <div className="h-2" style={{ background: c.course.coverColor }} />
              <div className="p-5">
                <Award className="size-7 text-primary" />
                <h3 className="mt-2 font-semibold">{c.course.title}</h3>
                <p className="text-xs text-muted-foreground">Issued {formatDate(c.issuedAt)} · {c.serial}</p>
                <Link href={`/certificates/${c.id}`} className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}>
                  <ExternalLink className="size-4" /> View certificate
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
