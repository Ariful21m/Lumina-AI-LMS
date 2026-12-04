"use client";

import { useActionState } from "react";
import { useState } from "react";
import Link from "next/link";
import { GraduationCap, BookUser, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { loginAction, registerAction, type AuthState } from "@/app/(auth)/actions";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const action = mode === "login" ? loginAction : registerAction;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, null);
  const [role, setRole] = useState<"STUDENT" | "INSTRUCTOR">("STUDENT");

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {next && <input type="hidden" name="next" value={next} />}

      {mode === "register" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" name="name" placeholder="Ada Lovelace" autoComplete="name" required />
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" placeholder="you@university.edu" autoComplete="email" required />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          placeholder="••••••••"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
        />
      </div>

      {mode === "register" && (
        <div className="flex flex-col gap-1.5">
          <Label>I am a…</Label>
          <input type="hidden" name="role" value={role} />
          <div className="grid grid-cols-2 gap-2">
            <RolePick active={role === "STUDENT"} onClick={() => setRole("STUDENT")} icon={<GraduationCap className="size-4" />} label="Student" />
            <RolePick active={role === "INSTRUCTOR"} onClick={() => setRole("INSTRUCTOR")} icon={<BookUser className="size-4" />} label="Instructor" />
          </div>
        </div>
      )}

      {state?.error && (
        <div className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          <AlertCircle className="size-4 shrink-0" />
          {state.error}
        </div>
      )}

      <Button type="submit" size="lg" disabled={pending} className="mt-1">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {mode === "login" ? "Sign in" : "Create account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {mode === "login" ? (
          <>
            New to Lumina?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}

function RolePick({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition",
        active
          ? "border-primary bg-primary/5 text-primary ring-2 ring-ring/30"
          : "border-border text-muted-foreground hover:bg-muted",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
