import { jwtVerify } from "jose";
import type { Role } from "@/lib/constants";

// Edge-safe (no Prisma / bcrypt / server-only) — used by middleware.
export const SESSION_COOKIE = "lumina_session";

export type SessionPayload = { userId: string; role: Role; name: string };

export async function verifySessionEdge(token: string): Promise<SessionPayload | null> {
  try {
    const secret = new TextEncoder().encode(process.env.AUTH_SECRET);
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
