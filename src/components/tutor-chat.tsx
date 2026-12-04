"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Loader2, Sparkles, BookText } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { askTutorAction } from "@/app/(app)/tutor/actions";

type Msg = { role: "user" | "assistant"; content: string; sources?: string[] };

const SUGGESTIONS = [
  "Summarize this course in 3 points",
  "Explain the hardest concept simply",
  "Quiz me on a key topic",
];

export function TutorChat({
  courseId,
  courseTitle,
  userName,
  initial,
}: {
  courseId: string;
  courseTitle: string;
  userName: string;
  initial: Msg[];
}) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || pending) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: q }]);
    setPending(true);
    try {
      const reply = await askTutorAction(courseId, q);
      setMessages((m) => [...m, { role: "assistant", content: reply.answer, sources: reply.sources }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Something went wrong. Please try again." }]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex h-[calc(100dvh-10rem)] flex-col card-base overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
        <span className="grid size-9 place-items-center rounded-xl brand-gradient text-white">
          <Sparkles className="size-4" />
        </span>
        <div>
          <div className="text-sm font-semibold">AI Tutor</div>
          <div className="text-xs text-muted-foreground">Grounded in {courseTitle}</div>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <span className="grid size-14 place-items-center rounded-2xl brand-gradient text-white">
              <Sparkles className="size-7" />
            </span>
            <div>
              <p className="font-semibold">Ask me anything about this course</p>
              <p className="mt-1 text-sm text-muted-foreground">I answer using the course&apos;s own materials.</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground transition hover:border-primary hover:text-primary"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
            {m.role === "assistant" ? (
              <span className="grid size-8 shrink-0 place-items-center rounded-lg brand-gradient text-white">
                <Sparkles className="size-4" />
              </span>
            ) : (
              <Avatar name={userName} size={32} />
            )}
            <div className={`max-w-[80%] ${m.role === "user" ? "items-end" : ""}`}>
              <div
                className={`whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                }`}
              >
                {m.content}
              </div>
              {m.sources && m.sources.length > 0 && (
                <div className="mt-1.5 space-y-1">
                  <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <BookText className="size-3.5" /> Sources from course materials
                  </div>
                  {m.sources.map((s, j) => (
                    <p key={j} className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground">
                      “{s}…”
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {pending && (
          <div className="flex gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg brand-gradient text-white">
              <Sparkles className="size-4" />
            </span>
            <div className="flex items-center gap-2 rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Thinking…
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask your tutor…"
          className="h-11 flex-1 rounded-xl border border-input bg-card px-4 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
        />
        <button
          type="submit"
          disabled={pending || !input.trim()}
          className="grid size-11 place-items-center rounded-xl brand-gradient text-white transition hover:opacity-95 disabled:opacity-40"
        >
          {pending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
        </button>
      </form>
    </div>
  );
}
