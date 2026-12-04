import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { slugify } from "@/lib/utils";

/**
 * Serverless hosts (Vercel) have a read-only filesystem, so uploaded files can't be
 * stored next to the app. Uploads work locally; on the live demo instructors can
 * still add materials as links or text notes.
 */
export const uploadsEnabled = !process.env.VERCEL && process.env.DISABLE_UPLOADS !== "true";

export const UPLOADS_DISABLED_MESSAGE =
  "File uploads are turned off on the live demo. Add a link or a text note instead, or run the app locally to upload files.";

/** Saves a file under /public/uploads and returns its public URL. */
export async function saveUpload(file: File, prefix = ""): Promise<string> {
  if (!uploadsEnabled) throw new Error(UPLOADS_DISABLED_MESSAGE);
  const ext = path.extname(file.name).toLowerCase();
  const safe = `${prefix}${Date.now().toString(36)}-${slugify(path.basename(file.name, ext)) || "file"}${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, safe), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${safe}`;
}
