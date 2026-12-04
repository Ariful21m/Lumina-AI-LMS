"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { QUESTION_TYPES, DIFFICULTIES, type QuestionType } from "@/lib/constants";
import { addQuestionAction } from "@/app/(app)/courses/assessment-actions";

const selectCls =
  "h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30";

export function QuestionForm({ quizId }: { quizId: string }) {
  const [type, setType] = useState<QuestionType>("MCQ");
  const formRef = useRef<HTMLFormElement>(null);
  const [token, action, pending] = useActionState(async (_prev: number, fd: FormData) => {
    await addQuestionAction(fd);
    return Date.now();
  }, 0);

  useEffect(() => {
    if (token) {
      formRef.current?.reset();
      setType("MCQ");
    }
  }, [token]);

  return (
    <form ref={formRef} action={action} className="grid gap-3 rounded-xl border border-dashed border-border p-4">
      <input type="hidden" name="quizId" value={quizId} />

      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <div className="flex flex-col gap-1.5">
          <Label>Type</Label>
          <select name="type" value={type} onChange={(e) => setType(e.target.value as QuestionType)} className={selectCls}>
            {QUESTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "MCQ" ? "Multiple choice" : t === "TRUE_FALSE" ? "True / False" : "Short answer"}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Question</Label>
          <Input name="prompt" placeholder="Enter the question" required />
        </div>
      </div>

      {type === "MCQ" && (
        <div className="grid gap-2">
          <Label>Options</Label>
          <div className="grid gap-2 sm:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <Input key={i} name={`option${i}`} placeholder={`Option ${i}`} required={i <= 2} />
            ))}
          </div>
          <Input name="correctAnswer" placeholder="Correct answer (must exactly match one option)" required />
        </div>
      )}

      {type === "TRUE_FALSE" && (
        <div className="flex flex-col gap-1.5">
          <Label>Correct answer</Label>
          <select name="correctAnswer" className={selectCls}>
            <option value="True">True</option>
            <option value="False">False</option>
          </select>
        </div>
      )}

      {type === "SHORT" && (
        <div className="flex flex-col gap-1.5">
          <Label>Model answer (used to auto-grade with AI)</Label>
          <Textarea name="correctAnswer" placeholder="The ideal answer" className="min-h-16" required />
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label>Difficulty</Label>
          <select name="difficulty" className={selectCls} defaultValue="Medium">
            {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Points</Label>
          <Input name="points" type="number" min={1} defaultValue={1} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Topic</Label>
          <Input name="topic" placeholder="e.g. Agile" />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Explanation (shown after grading)</Label>
        <Input name="explanation" placeholder="Why this is the answer" />
      </div>

      <Button type="submit" size="sm" variant="outline" className="justify-self-start" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add question
      </Button>
    </form>
  );
}
