import Link from "next/link";
import {
  MessagesSquare,
  Route,
  Trophy,
  BarChart3,
  Sparkles,
  FileQuestion,
  ArrowRight,
  GraduationCap,
  CheckCircle2,
} from "lucide-react";
import { Logo } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSessionPayload } from "@/lib/auth";
import { aiStatus } from "@/lib/ai";
import { APP_NAME } from "@/lib/constants";

export default async function Home() {
  const session = await getSessionPayload();
  const { live } = aiStatus();

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-border/60 glass">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how" className="hover:text-foreground">How it works</a>
            <a href="#ai" className="hover:text-foreground">AI</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {session ? (
              <Link href="/dashboard" className={buttonVariants({ size: "sm" })}>
                Dashboard <ArrowRight className="size-4" />
              </Link>
            ) : (
              <>
                <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  Sign in
                </Link>
                <Link href="/register" className={buttonVariants({ size: "sm" })}>
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="aurora relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <Badge tone="primary" className="mx-auto mb-5 animate-fade-up">
              <Sparkles className="size-3.5" /> AI-powered learning, done right
            </Badge>
            <h1 className="animate-fade-up text-balance text-4xl font-bold tracking-tight sm:text-6xl">
              The LMS where AI actually
              <span className="text-gradient"> teaches</span>.
            </h1>
            <p className="animate-fade-up mx-auto mt-5 max-w-2xl text-pretty text-lg text-muted-foreground">
              {APP_NAME} blends course management with a tutor that knows your materials, learning
              paths that adapt to each student, and gamified progress that keeps everyone moving.
            </p>
            <div className="animate-fade-up mt-8 flex items-center justify-center gap-3">
              <Link href="/register" className={buttonVariants({ size: "lg" })}>
                Start free <ArrowRight className="size-4" />
              </Link>
              {/* Plain anchor (not <Link>) so router prefetch doesn't trigger the
                  demo sign-in; full navigation follows the Set-Cookie redirect. */}
              <a href="/demo/login?as=student" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Explore demo
              </a>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              No setup needed · {live ? "Live Gemini AI" : "Runs fully offline (mock AI)"} · Free
            </p>
          </div>

          {/* Floating stat cards */}
          <div className="mx-auto mt-16 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { k: "12+", v: "Core features" },
              { k: "RAG", v: "Grounded tutor" },
              { k: "Adaptive", v: "Learning paths" },
              { k: "XP", v: "Gamified" },
            ].map((s) => (
              <div key={s.v} className="card-base p-4 text-center">
                <div className="text-2xl font-bold text-gradient">{s.k}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{s.v}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-20">
        <SectionHeading
          eyebrow="What makes it different"
          title="Four features that set Lumina apart"
          subtitle="Beyond standard course management — the parts students and instructors actually feel."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <FeatureCard
            icon={<MessagesSquare className="size-5" />}
            title="AI Tutor (RAG)"
            desc="A conversational tutor that answers from your course's own uploaded materials — with citations, not hallucinations."
          />
          <FeatureCard
            icon={<Route className="size-5" />}
            title="Adaptive Learning Paths"
            desc="Personalized roadmaps that re-order topics and difficulty based on each student's real performance."
          />
          <FeatureCard
            icon={<Trophy className="size-5" />}
            title="Gamification"
            desc="XP, levels, badges, streaks and leaderboards turn consistent study into a habit."
          />
          <FeatureCard
            icon={<BarChart3 className="size-5" />}
            title="Analytics Dashboards"
            desc="Students see their weak spots; instructors see who needs help — all in clear visual dashboards."
          />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-y border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <SectionHeading eyebrow="How it works" title="From enrollment to certificate" />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { n: 1, icon: <GraduationCap className="size-5" />, t: "Enroll & learn", d: "Browse courses, watch materials, and track lesson-by-lesson progress." },
              { n: 2, icon: <FileQuestion className="size-5" />, t: "Practice with AI", d: "Auto-generated quizzes, instant grading, and a tutor available 24/7." },
              { n: 3, icon: <Trophy className="size-5" />, t: "Earn & complete", d: "Collect XP and badges, finish the path, and download your certificate." },
            ].map((s) => (
              <div key={s.n} className="relative">
                <div className="grid size-11 place-items-center rounded-xl brand-gradient text-white">{s.icon}</div>
                <h3 className="mt-4 font-semibold">{s.t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI band */}
      <section id="ai" className="mx-auto max-w-6xl px-5 py-20">
        <div className="card-base overflow-hidden">
          <div className="grid md:grid-cols-2">
            <div className="p-8 sm:p-10">
              <Badge tone="accent" className="mb-4"><Sparkles className="size-3.5" /> Free & private</Badge>
              <h3 className="text-2xl font-bold tracking-tight">Real AI, zero lock-in</h3>
              <p className="mt-3 text-muted-foreground">
                Lumina runs fully offline with a built-in mock engine, or connects to Google Gemini's
                free tier for live AI. Swap providers with one environment variable.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm">
                {["No paid services required", "Question generation from your notes", "Grounded answers with sources", "Graceful fallback if AI is offline"].map((t) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <CheckCircle2 className="size-4 text-success" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative hidden brand-gradient p-10 md:block">
              <div className="absolute inset-0 opacity-30 [background:radial-gradient(20rem_20rem_at_70%_30%,white,transparent_60%)]" />
              <div className="relative space-y-3">
                <ChatBubble who="student">Explain the waterfall model simply.</ChatBubble>
                <ChatBubble who="tutor">
                  Waterfall is sequential — each phase (requirements → design → build → test) finishes
                  before the next begins. Source: <em>Process Models (Notes)</em>.
                </ChatBubble>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-6xl px-5 pb-24">
        <div className="relative overflow-hidden rounded-2xl brand-gradient p-10 text-center text-white sm:p-16">
          <div className="absolute inset-0 opacity-25 [background:radial-gradient(30rem_30rem_at_50%_0%,white,transparent_60%)]" />
          <h2 className="relative text-3xl font-bold sm:text-4xl">Ready to learn smarter?</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/85">
            Create a free account and explore the full platform with seeded demo data.
          </p>
          <Link
            href="/register"
            className="relative mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-zinc-900 shadow-sm transition hover:opacity-95"
          >
            Get started <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <Logo />
          <p>Built with Next.js · Agile · Team &ldquo;We Are Valorant&rdquo;</p>
        </div>
      </footer>
    </div>
  );
}

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold text-primary">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="card-base group p-6 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary transition group-hover:brand-gradient group-hover:text-white">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}

function ChatBubble({ who, children }: { who: "student" | "tutor"; children: React.ReactNode }) {
  const isStudent = who === "student";
  return (
    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${isStudent ? "ml-auto bg-white/20 text-white" : "bg-white text-zinc-900"}`}>
      {children}
    </div>
  );
}
