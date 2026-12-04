import Link from "next/link";
import { Sparkles, MessagesSquare, Route, Trophy } from "lucide-react";
import { Logo } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Left: brand showcase */}
      <div className="relative hidden flex-col justify-between overflow-hidden brand-gradient p-10 text-white lg:flex">
        <div className="absolute inset-0 opacity-30 [background:radial-gradient(30rem_30rem_at_20%_20%,white,transparent_60%)]" />
        <Logo href="/" className="relative [&_span]:text-white" />
        <div className="relative max-w-md">
          <h2 className="text-3xl font-bold leading-tight">
            Learning that adapts to you.
          </h2>
          <p className="mt-3 text-white/80">
            An AI learning platform with a tutor that knows your course, paths that adapt to your
            progress, and rewards that keep you going.
          </p>
          <ul className="mt-8 space-y-3 text-sm">
            <Feature icon={<MessagesSquare className="size-4" />} text="RAG tutor grounded in your materials" />
            <Feature icon={<Route className="size-4" />} text="Adaptive learning paths" />
            <Feature icon={<Sparkles className="size-4" />} text="AI-generated quizzes & feedback" />
            <Feature icon={<Trophy className="size-4" />} text="XP, badges & streaks" />
          </ul>
        </div>
        <p className="relative text-xs text-white/60">© {new Date().getFullYear()} Lumina · Built with Agile</p>
      </div>

      {/* Right: form */}
      <div className="aurora flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo href="/" />
          </div>
          {children}
          <p className="mt-8 text-center text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">
              ← Back to home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Feature({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="grid size-8 place-items-center rounded-lg bg-white/15">{icon}</span>
      {text}
    </li>
  );
}
