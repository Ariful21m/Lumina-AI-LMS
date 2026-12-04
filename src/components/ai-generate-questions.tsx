"use client";

import { useActionState } from "react";
import { Sparkles, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DIFFICULTIES } from "@/lib/constants";
import { generateQuestionsAction, type GenState } from "@/app/(app)/courses/assessment-actions";

export function AIGenerateQuestions({ quizId }: { quizId: string }) {
  const [state, action, pending] = useActionState<GenState, FormData>(generateQuestionsAction, null);

  return (
    <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg brand-gradient text-white">
          <Sparkles className="size-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold">Generate questions with AI</h3>
          <p className="text-xs text-muted-foreground">Builds questions from this course&apos;s lesson materials.</p>
        </div>
      </div>

      <form action={action} className="mt-3 flex flex-wrap items-end gap-2">
        <input type="hidden" name="quizId" value={quizId} />
        <div className="flex flex-col gap-1">
          <Label className="text-xs">How many</Label>
          <Input name="count" type="number" min={1} max={10} defaultValue={5} className="h-9 w-20" />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs">Difficulty</Label>
          <select name="difficulty" defaultValue="Medium" className="h-9 rounded-lg border border-input bg-card px-2 text-sm">
            {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {pending ? "Generating…" : "Generate"}
        </Button>
      </form>

      {state?.error && (
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          <AlertCircle className="size-4 shrink-0" /> {state.error}
        </div>
      )}
      {state?.added ? (
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
          <CheckCircle2 className="size-4 shrink-0" /> Added {state.added} questions — review and edit them below.
        </div>
      ) : null}
    </div>
  );
}
