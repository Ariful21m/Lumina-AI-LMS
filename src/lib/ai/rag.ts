import { db } from "@/lib/db";
import { getAI } from "./index";

/** Split text into overlapping word chunks suitable for embedding. */
export function chunkText(text: string, wordsPerChunk = 120, overlap = 25): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += wordsPerChunk - overlap) {
    chunks.push(words.slice(i, i + wordsPerChunk).join(" "));
    if (i + wordsPerChunk >= words.length) break;
  }
  return chunks;
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

/** Embed + store chunks for one material (idempotent: clears prior chunks). */
export async function indexMaterial(materialId: string, courseId: string, text: string) {
  const chunks = chunkText(text);
  await db.embedding.deleteMany({ where: { materialId } });
  if (chunks.length === 0) return 0;
  const vectors = await getAI().embed(chunks);
  await db.embedding.createMany({
    data: chunks.map((chunk, i) => ({
      courseId,
      materialId,
      chunk,
      vector: JSON.stringify(vectors[i] ?? []),
    })),
  });
  return chunks.length;
}

/** Embed every text-bearing material in a course (wipes any prior index). */
async function buildIndex(courseId: string) {
  await db.embedding.deleteMany({ where: { courseId } });
  const materials = await db.material.findMany({
    where: { lesson: { module: { courseId } }, textContent: { not: "" } },
  });
  for (const m of materials) await indexMaterial(m.id, courseId, m.textContent);
}

/** Build the vector index for a course from all its material text, if missing. */
export async function ensureIndexed(courseId: string) {
  const existing = await db.embedding.count({ where: { courseId } });
  if (existing === 0) await buildIndex(courseId);
}

/** Retrieve the top-k most relevant chunks in a course for a query. */
export async function retrieve(courseId: string, query: string, k = 4) {
  await ensureIndexed(courseId);
  const [qv] = await getAI().embed([query]);
  let rows = await db.embedding.findMany({ where: { courseId } });
  if (rows.length === 0) return [] as { chunk: string; score: number }[];

  // If the stored vectors were made by a different provider (different dim),
  // rebuild the index so cosine similarity is meaningful.
  if ((JSON.parse(rows[0].vector) as number[]).length !== qv.length) {
    await buildIndex(courseId);
    rows = await db.embedding.findMany({ where: { courseId } });
  }

  return rows
    .map((r) => ({ chunk: r.chunk, score: cosine(qv, JSON.parse(r.vector) as number[]) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
