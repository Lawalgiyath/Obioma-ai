import { NextRequest, NextResponse } from "next/server";

/**
 * Fast edge cookie check for auth routes (no DB call, zero heavy imports).
 * Real data routes (/api/sync, /api/ai/assistant) verify the full session server-side.
 */
export function middleware(request: NextRequest) {
  const hasCookie =
    request.cookies.has("better-auth.session_token") ||
    request.cookies.has("__Secure-better-auth.session_token");
  const { pathname } = request.nextUrl;

  if (hasCookie && (pathname === "/sign-in" || pathname === "/sign-up")) {
    return NextResponse.redirect(new URL("/app", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/sign-in", "/sign-up"],
};
