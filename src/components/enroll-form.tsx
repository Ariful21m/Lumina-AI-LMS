"use client";

import { useActionState } from "react";
import { BookOpen, Loader2, AlertCircle, Lock, KeyRound, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { enrollAction, type EnrollState } from "@/app/(app)/courses/actions";

export function EnrollForm({
  courseId,
  policy,
  allowedDomain,
}: {
  courseId: string;
  policy: string;
  allowedDomain: string | null;
}) {
  const [state, formAction, pending] = useActionState<EnrollState, FormData>(enrollAction, null);
  const gated = policy === "CODE" || !!allowedDomain;

  return (
    <form action={formAction} className="mt-5 flex max-w-md flex-col gap-3">
      <input type="hidden" name="courseId" value={courseId} />

      {gated && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="warning"><Lock className="size-3.5" /> Restricted enrollment</Badge>
          {allowedDomain && (
            <Badge tone="neutral"><Building2 className="size-3.5" /> @{allowedDomain} only</Badge>
          )}
        </div>
      )}

      {policy === "CODE" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="code" className="flex items-center gap-1.5"><KeyRound className="size-4" /> Enrollment code</Label>
          <Input id="code" name="code" placeholder="e.g. AB12CD" autoCapitalize="characters" required className="uppercase" />
        </div>
      )}

      {gated && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="note">Your student ID <span className="text-muted-foreground">(optional)</span></Label>
          <Input id="note" name="note" placeholder="e.g. 23103233" />
        </div>
      )}

      {state?.error && (
        <div className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          <AlertCircle className="size-4 shrink-0" /> {state.error}
        </div>
      )}

      <Button type="submit" size="lg" disabled={pending} className="self-start">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <BookOpen className="size-4" />}
        {gated ? "Join course" : "Enroll for free"}
      </Button>
    </form>
  );
}
