import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionEdge } from "@/lib/session-edge";

// Routes that require any authenticated user.
const PROTECTED = ["/dashboard", "/courses", "/tutor", "/path", "/leaderboard", "/certificates", "/profile", "/admin", "/instructor", "/notifications"];
// Routes only for unauthenticated visitors.
const AUTH_PAGES = ["/login", "/register"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionEdge(token) : null;

  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isAuthPage = AUTH_PAGES.some((p) => pathname.startsWith(p));

  if (isProtected && !session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (isAuthPage && session) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Admin area gate.
  if (pathname.startsWith("/admin") && session && session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/courses/:path*",
    "/tutor/:path*",
    "/path/:path*",
    "/leaderboard/:path*",
    "/certificates/:path*",
    "/profile/:path*",
    "/admin/:path*",
    "/instructor/:path*",
    "/notifications/:path*",
    "/login",
    "/register",
  ],
};
