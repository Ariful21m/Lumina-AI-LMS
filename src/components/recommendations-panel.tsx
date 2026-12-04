"use client";

import { useActionState } from "react";
import { Sparkles, Loader2, BookOpen, Target, Zap, Lightbulb } from "lucide-react";
import { refreshRecommendationsAction, type RecState } from "@/app/(app)/ai-actions";

type Rec = { id: string; type: string; title: string; reason: string };

const ICON: Record<string, React.ReactNode> = {
  RESOURCE: <BookOpen className="size-4" />,
  TOPIC: <Target className="size-4" />,
  ACTION: <Zap className="size-4" />,
};

export function RecommendationsPanel({
  recs,
  courseId = null,
}: {
  recs: Rec[];
  courseId?: string | null;
}) {
  const [, action, pending] = useActionState<RecState, FormData>(refreshRecommendationsAction, null);

  return (
    <div className="card-base p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-4 text-primary" /> Recommended for you
        </h2>
        <form action={action}>
          {courseId && <input type="hidden" name="courseId" value={courseId} />}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition hover:bg-muted disabled:opacity-50"
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
            {pending ? "Thinking…" : "Refresh"}
          </button>
        </form>
      </div>

      {recs.length === 0 ? (
        <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-6 text-center">
          <Lightbulb className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Tap <span className="font-medium text-foreground">Refresh</span> for AI suggestions based on your progress.</p>
        </div>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {recs.map((r) => (
            <li key={r.id} className="flex gap-3 rounded-xl bg-muted/40 p-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                {ICON[r.type] ?? <Lightbulb className="size-4" />}
              </span>
              <div>
                <div className="text-sm font-medium">{r.title}</div>
                <div className="text-xs text-muted-foreground">{r.reason}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
