import { GoogleGenAI } from "@google/genai";
import type { AIProvider, GenQuestion, GradeResult, RecItem } from "./types";
import type { Difficulty } from "@/lib/constants";
import { MockProvider } from "./mock";

function parseJson<T>(text: string, fallback: T): T {
  try {
    const cleaned = text
      .trim()
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/, "")
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

/**
 * Real AI via Google Gemini (free tier). Every method degrades gracefully to
 * the offline MockProvider if the API key is missing/invalid, the network
 * fails, or the model returns something unparseable — so the app never breaks.
 */
export class GeminiProvider implements AIProvider {
  readonly id = "gemini" as const;
  private ai: GoogleGenAI;
  private model: string;
  private embedModel: string;
  private fallback = new MockProvider();

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
    this.model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    this.embedModel = process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001";
  }

  private async generate(prompt: string, json = false): Promise<string> {
    const res = await this.ai.models.generateContent({
      model: this.model,
      contents: prompt,
      config: json ? { responseMimeType: "application/json" } : undefined,
    });
    return res.text ?? "";
  }

  async embed(texts: string[]): Promise<number[][]> {
    try {
      const res = await this.ai.models.embedContent({
        model: this.embedModel,
        contents: texts,
        config: { outputDimensionality: 768 },
      });
      const embeddings = res.embeddings ?? [];
      const out = embeddings.map((e) => e.values ?? []);
      if (out.length !== texts.length || out.some((v) => v.length === 0)) {
        return this.fallback.embed(texts);
      }
      return out;
    } catch {
      return this.fallback.embed(texts);
    }
  }

  async generateQuestions(args: {
    sourceText: string;
    count: number;
    difficulty?: Difficulty;
    topic?: string;
  }): Promise<GenQuestion[]> {
    try {
      const prompt = `You are an exam author. Using ONLY the source material below, write ${args.count} ${
        args.difficulty ?? "Medium"
      } quiz questions${args.topic ? ` about "${args.topic}"` : ""}.
Return a JSON array. Each item: {"type":"MCQ"|"TRUE_FALSE"|"SHORT","prompt":string,"options":string[],"correctAnswer":string,"explanation":string,"difficulty":"Easy"|"Medium"|"Hard","topic":string}.
For MCQ provide exactly 4 options with one correct. For TRUE_FALSE options must be ["True","False"]. For SHORT use an empty options array.
SOURCE:
"""${args.sourceText.slice(0, 6000)}"""`;
      const raw = await this.generate(prompt, true);
      const parsed = parseJson<GenQuestion[]>(raw, []);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return this.fallback.generateQuestions(args);
      }
      return parsed.map((q) => ({
        type: q.type ?? "MCQ",
        prompt: q.prompt ?? "",
        options: Array.isArray(q.options) ? q.options : [],
        correctAnswer: q.correctAnswer ?? "",
        explanation: q.explanation ?? "",
        difficulty: q.difficulty ?? args.difficulty ?? "Medium",
        topic: q.topic ?? args.topic ?? "General",
      }));
    } catch {
      return this.fallback.generateQuestions(args);
    }
  }

  async tutorAnswer(args: {
    question: string;
    context: string;
    history: { role: "user" | "assistant"; content: string }[];
    courseTitle: string;
  }): Promise<{ answer: string }> {
    try {
      const history = args.history
        .slice(-6)
        .map((t) => `${t.role === "user" ? "Student" : "Tutor"}: ${t.content}`)
        .join("\n");
      const prompt = `You are Lumina, a friendly, encouraging AI tutor for the course "${args.courseTitle}".
Answer the student's question using ONLY the course context below. If the context doesn't contain the answer, say so honestly and suggest what to study. Keep it concise and clear; use short paragraphs or bullets.

COURSE CONTEXT:
"""${args.context.slice(0, 6000)}"""

${history ? `CONVERSATION SO FAR:\n${history}\n` : ""}
Student: ${args.question}
Tutor:`;
      const answer = await this.generate(prompt, false);
      return { answer: answer.trim() || (await this.fallback.tutorAnswer(args)).answer };
    } catch {
      return this.fallback.tutorAnswer(args);
    }
  }

  async recommend(args: {
    courseTitle: string;
    weakTopics: string[];
    recentScore: number;
  }): Promise<RecItem[]> {
    try {
      const prompt = `A student in "${args.courseTitle}" recently scored ${Math.round(
        args.recentScore,
      )}%. Their weak topics: ${args.weakTopics.join(", ") || "none identified"}.
Suggest 3-4 personalized next steps as a JSON array of {"type":"RESOURCE"|"TOPIC"|"ACTION","title":string,"reason":string}.`;
      const raw = await this.generate(prompt, true);
      const parsed = parseJson<RecItem[]>(raw, []);
      if (!Array.isArray(parsed) || parsed.length === 0) return this.fallback.recommend(args);
      return parsed;
    } catch {
      return this.fallback.recommend(args);
    }
  }

  async gradeShortAnswer(args: {
    question: string;
    expected: string;
    answer: string;
    maxPoints: number;
  }): Promise<GradeResult> {
    try {
      const prompt = `Grade this short answer out of ${args.maxPoints} points.
Question: ${args.question}
Model answer: ${args.expected}
Student answer: ${args.answer}
Return JSON: {"score": number (0-${args.maxPoints}), "feedback": string (one or two sentences)}.`;
      const raw = await this.generate(prompt, true);
      const parsed = parseJson<GradeResult>(raw, { score: -1, feedback: "" });
      if (parsed.score < 0 || typeof parsed.score !== "number") {
        return this.fallback.gradeShortAnswer(args);
      }
      return {
        score: Math.max(0, Math.min(args.maxPoints, Math.round(parsed.score))),
        feedback: parsed.feedback || "Graded.",
      };
    } catch {
      return this.fallback.gradeShortAnswer(args);
    }
  }
}
