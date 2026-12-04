import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { demoLoginEnabled } from "@/lib/demo";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
      <p className="mt-1 text-sm text-muted-foreground">Sign in to continue learning.</p>

      <div className="mt-6">
        <AuthForm mode="login" next={next} />
      </div>

      <div className="mt-6 rounded-xl border border-dashed border-border bg-card/50 p-3 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">Demo accounts (password: <code>password123</code>)</p>
        <p className="mt-1">student@lumina.edu · instructor@lumina.edu · admin@lumina.edu</p>
        {demoLoginEnabled() && (
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="w-full text-foreground">Or explore instantly as:</span>
            {(["student", "instructor", "admin"] as const).map((role) => (
              <a
                key={role}
                href={`/demo/login?as=${role}`}
                className="rounded-lg border border-border bg-background px-3 py-1.5 font-medium capitalize text-foreground hover:border-primary hover:text-primary"
              >
                {role}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
