import type { AIProvider } from "./types";
import { MockProvider } from "./mock";
import { GeminiProvider } from "./gemini";

let cached: AIProvider | null = null;

/** Resolve the active AI provider from env (cached for the process). */
export function getAI(): AIProvider {
  if (cached) return cached;
  const mode = (process.env.AI_PROVIDER || "auto").toLowerCase();
  const key = process.env.GEMINI_API_KEY?.trim();

  if (mode === "mock" || (mode === "auto" && !key)) {
    cached = new MockProvider();
  } else if ((mode === "gemini" || mode === "auto") && key) {
    cached = new GeminiProvider(key);
  } else {
    cached = new MockProvider();
  }
  return cached;
}

/** Whether real AI is active — used to show a badge in the UI. */
export function aiStatus(): { provider: "mock" | "gemini"; live: boolean } {
  const p = getAI();
  return { provider: p.id, live: p.id === "gemini" };
}

export * from "./types";
export * from "./rag";
