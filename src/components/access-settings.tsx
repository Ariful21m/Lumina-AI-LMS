"use client";

import { useState } from "react";
import { Globe, Lock, RefreshCw } from "lucide-react";
import { Input, Label } from "@/components/ui/input";
import { genCode } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function AccessSettings({
  defaultPolicy = "OPEN",
  defaultCode = "",
  defaultDomain = "",
}: {
  defaultPolicy?: string;
  defaultCode?: string;
  defaultDomain?: string;
}) {
  const [policy, setPolicy] = useState(defaultPolicy === "CODE" ? "CODE" : "OPEN");
  const [code, setCode] = useState(defaultCode || "");

  return (
    <div className="grid gap-3 rounded-xl border border-border bg-muted/30 p-4">
      <Label>Who can enroll?</Label>
      <div className="grid grid-cols-2 gap-2">
        <PolicyPick
          active={policy === "OPEN"}
          onClick={() => setPolicy("OPEN")}
          icon={<Globe className="size-4" />}
          label="Open"
          desc="Anyone can join"
        />
        <PolicyPick
          active={policy === "CODE"}
          onClick={() => setPolicy("CODE")}
          icon={<Lock className="size-4" />}
          label="Code required"
          desc="Only with a join code"
        />
      </div>
      <input type="hidden" name="enrollmentPolicy" value={policy} />

      {policy === "CODE" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="enrollmentCode">Join code</Label>
          <div className="flex gap-2">
            <Input
              id="enrollmentCode"
              name="enrollmentCode"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Leave blank to auto-generate"
              className="uppercase"
            />
            <button
              type="button"
              onClick={() => setCode(genCode())}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm transition hover:bg-muted"
            >
              <RefreshCw className="size-4" /> Generate
            </button>
          </div>
          <p className="text-xs text-muted-foreground">Share this code with your class so they can join.</p>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="allowedDomain">
          Institution email domain <span className="text-muted-foreground">(optional)</span>
        </Label>
        <Input id="allowedDomain" name="allowedDomain" defaultValue={defaultDomain} placeholder="e.g. iubat.edu" />
        <p className="text-xs text-muted-foreground">Only students whose email is on this domain can enroll.</p>
      </div>
    </div>
  );
}

function PolicyPick({
  active,
  onClick,
  icon,
  label,
  desc,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  desc: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2.5 text-left transition",
        active ? "border-primary bg-primary/5 ring-2 ring-ring/30" : "border-border hover:bg-muted",
      )}
    >
      <span className={cn("flex items-center gap-1.5 text-sm font-medium", active && "text-primary")}>
        {icon} {label}
      </span>
      <span className="text-xs text-muted-foreground">{desc}</span>
    </button>
  );
}
