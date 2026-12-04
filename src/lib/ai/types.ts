import type { Difficulty, QuestionType } from "@/lib/constants";

export type GenQuestion = {
  type: QuestionType;
  prompt: string;
  options: string[]; // empty for SHORT
  correctAnswer: string;
  explanation: string;
  difficulty: Difficulty;
  topic: string;
};

export type TutorTurn = { role: "user" | "assistant"; content: string };

export type TutorResult = { answer: string; sources: string[] };

export type RecItem = {
  type: "RESOURCE" | "TOPIC" | "ACTION";
  title: string;
  reason: string;
};

export type GradeResult = { score: number; feedback: string };

export interface AIProvider {
  readonly id: "mock" | "gemini";

  /** Generate quiz questions grounded in the supplied source text. */
  generateQuestions(args: {
    sourceText: string;
    count: number;
    difficulty?: Difficulty;
    topic?: string;
  }): Promise<GenQuestion[]>;

  /** Answer a student question using retrieved course context (RAG). */
  tutorAnswer(args: {
    question: string;
    context: string;
    history: TutorTurn[];
    courseTitle: string;
  }): Promise<{ answer: string }>;

  /** Produce embeddings for a batch of texts (used for retrieval). */
  embed(texts: string[]): Promise<number[][]>;

  /** Recommend resources / topics / actions from performance signals. */
  recommend(args: {
    courseTitle: string;
    weakTopics: string[];
    recentScore: number;
  }): Promise<RecItem[]>;

  /** Grade a free-text short answer against an expected answer. */
  gradeShortAnswer(args: {
    question: string;
    expected: string;
    answer: string;
    maxPoints: number;
  }): Promise<GradeResult>;
}
