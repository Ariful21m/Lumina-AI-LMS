import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Logo } from "@/components/brand";
import { PrintButton } from "@/components/print-button";
import { formatDate } from "@/lib/utils";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Certificate" };

export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const cert = await db.certificate.findUnique({
    where: { id },
    include: {
      user: { select: { name: true } },
      course: { include: { instructor: { select: { name: true } } } },
    },
  });
  if (!cert) notFound();
  if (cert.userId !== user.id && (user.role as Role) !== "ADMIN") notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href="/certificates" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Certificates
        </Link>
        <PrintButton />
      </div>

      {/* Certificate */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-primary/20 bg-card p-8 text-center shadow-sm sm:p-12">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background:radial-gradient(28rem_28rem_at_50%_0%,var(--primary),transparent_60%)]" />
        <div className="relative">
          <div className="flex justify-center"><Logo href={null} /></div>

          <p className="mt-8 text-sm font-medium uppercase tracking-[0.3em] text-muted-foreground">Certificate of Completion</p>
          <p className="mt-6 text-sm text-muted-foreground">This certifies that</p>
          <h1 className="mt-2 text-3xl font-bold text-gradient sm:text-4xl">{cert.user.name}</h1>
          <p className="mt-4 text-sm text-muted-foreground">has successfully completed</p>
          <h2 className="mt-2 text-xl font-semibold sm:text-2xl">{cert.course.title}</h2>

          <div className="mx-auto mt-10 flex max-w-md items-end justify-between gap-6">
            <div className="flex-1 border-t border-border pt-2 text-sm">
              <div className="font-medium">{cert.course.instructor.name}</div>
              <div className="text-xs text-muted-foreground">Instructor</div>
            </div>
            <div className="flex-1 border-t border-border pt-2 text-sm">
              <div className="font-medium">{formatDate(cert.issuedAt)}</div>
              <div className="text-xs text-muted-foreground">Date issued</div>
            </div>
          </div>

          <p className="mt-8 text-xs text-muted-foreground">
            Verification ID: <span className="font-mono">{cert.serial}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
