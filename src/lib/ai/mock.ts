import type { AIProvider, GenQuestion, GradeResult, RecItem } from "./types";
import type { Difficulty } from "@/lib/constants";

const EMBED_DIM = 256;
const STOP = new Set(
  "the a an and or of to in is are was were be been for on with as by at from this that these those it its into than then so such not no can will would should could may might do does did has have had we you they he she them his her their our your".split(
    " ",
  ),
);

function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z][a-z'-]+/g) ?? []).filter(
    (t) => t.length > 2 && !STOP.has(t),
  );
}

// Deterministic string hash (FNV-1a).
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25);
}

/**
 * Offline AI: no network, fully deterministic. Embeddings are lexical
 * (hashed bag-of-words) so cosine similarity gives genuine retrieval, making
 * the RAG tutor and recommendations behave plausibly without any API key.
 */
export class MockProvider implements AIProvider {
  readonly id = "mock" as const;

  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((text) => {
      const v = new Array(EMBED_DIM).fill(0);
      const toks = tokenize(text);
      for (const tok of toks) v[hash(tok) % EMBED_DIM] += 1;
      const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
      return v.map((x) => x / norm);
    });
  }

  async generateQuestions(args: {
    sourceText: string;
    count: number;
    difficulty?: Difficulty;
    topic?: string;
  }): Promise<GenQuestion[]> {
    const sentences = splitSentences(args.sourceText);
    const difficulty = args.difficulty ?? "Medium";
    const topic = args.topic || "General";
    const out: GenQuestion[] = [];

    for (let i = 0; i < args.count && i < Math.max(sentences.length, args.count); i++) {
      const sentence = sentences[i % Math.max(sentences.length, 1)] ?? "";
      const keywords = tokenize(sentence);
      const answer = keywords.sort((a, b) => b.length - a.length)[0] ?? "concept";

      if (i % 3 === 2 && sentence) {
        // True/False — flip every other one to false.
        const makeFalse = i % 2 === 0;
        out.push({
          type: "TRUE_FALSE",
          prompt: makeFalse
            ? `True or False: ${sentence.replace(answer, "an unrelated idea")}`
            : `True or False: ${sentence}`,
          options: ["True", "False"],
          correctAnswer: makeFalse ? "False" : "True",
          explanation: makeFalse
            ? "The statement was altered from the source material."
            : "This statement is supported by the material.",
          difficulty,
          topic,
        });
      } else if (sentence) {
        const distractors = keywords
          .filter((k) => k !== answer)
          .slice(0, 3)
          .map((k) => k);
        while (distractors.length < 3) distractors.push(`option ${distractors.length + 1}`);
        const options = shuffleStable([answer, ...distractors], i);
        out.push({
          type: "MCQ",
          prompt: `Which term best completes this idea: "${sentence.replace(
            answer,
            "_____",
          )}"?`,
          options,
          correctAnswer: answer,
          explanation: `The source states: "${sentence}"`,
          difficulty,
          topic,
        });
      } else {
        out.push({
          type: "SHORT",
          prompt: `In one sentence, explain a key idea about ${topic}.`,
          options: [],
          correctAnswer: topic,
          explanation: "Open-ended; graded on relevance to the topic.",
          difficulty,
          topic,
        });
      }
    }
    return out;
  }

  async tutorAnswer(args: {
    question: string;
    context: string;
    history: { role: "user" | "assistant"; content: string }[];
    courseTitle: string;
  }): Promise<{ answer: string }> {
    const context = args.context.trim();
    if (!context) {
      return {
        answer:
          "I couldn't find anything in this course's materials about that yet. Try uploading related notes, or ask your instructor to add a lesson on this topic.",
      };
    }
    const sentences = splitSentences(context);
    const qTokens = new Set(tokenize(args.question));
    const ranked = sentences
      .map((s) => ({ s, score: tokenize(s).filter((t) => qTokens.has(t)).length }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .filter((r) => r.score > 0)
      .map((r) => r.s);

    const body =
      ranked.length > 0
        ? ranked.map((s) => `• ${s}`).join("\n")
        : sentences.slice(0, 2).map((s) => `• ${s}`).join("\n");

    return {
      answer: `Here's what the **${args.courseTitle}** materials say about that:\n\n${body}\n\nWould you like me to give an example or quiz you on this?`,
    };
  }

  async recommend(args: {
    courseTitle: string;
    weakTopics: string[];
    recentScore: number;
  }): Promise<RecItem[]> {
    const recs: RecItem[] = [];
    const weak = args.weakTopics.slice(0, 3);
    for (const topic of weak) {
      recs.push({
        type: "TOPIC",
        title: `Revisit: ${topic}`,
        reason: `Your recent answers on "${topic}" were below target. A focused review will lift your score.`,
      });
    }
    if (args.recentScore < 60) {
      recs.push({
        type: "ACTION",
        title: "Retake the latest quiz after review",
        reason: `Your last score was ${Math.round(args.recentScore)}%. Re-attempting after review reinforces weak areas.`,
      });
    } else if (args.recentScore >= 85) {
      recs.push({
        type: "ACTION",
        title: "Try an Advanced challenge quiz",
        reason: `You're scoring ${Math.round(args.recentScore)}% — ready to stretch with harder questions.`,
      });
    }
    recs.push({
      type: "RESOURCE",
      title: `Summary notes for ${args.courseTitle}`,
      reason: "Consolidate the core ideas before your next assessment.",
    });
    return recs;
  }

  async gradeShortAnswer(args: {
    question: string;
    expected: string;
    answer: string;
    maxPoints: number;
  }): Promise<GradeResult> {
    const expected = new Set(tokenize(args.expected + " " + args.question));
    const given = tokenize(args.answer);
    if (given.length === 0) {
      return { score: 0, feedback: "No answer provided." };
    }
    const hits = given.filter((t) => expected.has(t)).length;
    const coverage = Math.min(1, hits / Math.max(3, expected.size * 0.4));
    const score = Math.round(coverage * args.maxPoints);
    const feedback =
      coverage >= 0.8
        ? "Strong answer — covers the key ideas."
        : coverage >= 0.5
          ? "Partially correct. You touched some key points but missed others."
          : "Needs work. Review the core concepts and try to be more specific.";
    return { score, feedback };
  }
}

// Deterministic shuffle so generated quizzes are stable across reloads.
function shuffleStable<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
