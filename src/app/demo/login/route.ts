import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { signSession, SESSION_COOKIE } from "@/lib/auth";
import type { Role } from "@/lib/constants";
import { demoLoginEnabled } from "@/lib/demo";

// Dev-only convenience: one-click sign-in as a seeded demo actor, used to run the
// three-actor live demo (Student / Instructor / Admin) side by side. Each actor is
// opened on its own host (e.g. student.localhost) so they get independent cookie
// jars and stay logged in simultaneously. Off in production unless the public
// live demo opts in with ENABLE_DEMO_LOGIN=true (see lib/demo.ts).

const ACTORS: Record<string, string> = {
  student: "student@lumina.edu",
  instructor: "instructor@lumina.edu",
  admin: "admin@lumina.edu",
};

const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export async function GET(req: NextRequest) {
  if (!demoLoginEnabled()) {
    return new NextResponse("Not found", { status: 404 });
  }

  const as = (req.nextUrl.searchParams.get("as") ?? "student").toLowerCase();
  const email = ACTORS[as];
  if (!email) {
    return new NextResponse(
      `Unknown actor "${as}". Use one of: ${Object.keys(ACTORS).join(", ")}.`,
      { status: 400 }
    );
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    return new NextResponse(
      `Demo user ${email} not found. Seed the database first: npm run db:reset`,
      { status: 404 }
    );
  }

  const token = await signSession({
    userId: user.id,
    role: user.role as Role,
    name: user.name,
  });

  // Redirect back to /dashboard on the SAME host the request came in on
  // (e.g. student.localhost) — not the server's default host — so the per-actor
  // subdomain keeps its own cookie jar instead of bouncing to plain localhost.
  const host = req.headers.get("host") ?? req.nextUrl.host;
  const proto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");

  // Set the cookie directly on the redirect response so it reliably attaches.
  const res = NextResponse.redirect(`${proto}://${host}/dashboard`);
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: false, // dev only; demo subdomains are served over http
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return res;
}
