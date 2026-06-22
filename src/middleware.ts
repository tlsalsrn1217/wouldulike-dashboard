import { NextRequest, NextResponse } from "next/server";

/**
 * Password gate. When DASHBOARD_PASSWORD is set, every page/API request must
 * carry a valid `wul_auth` cookie (set after logging in at /login). When the
 * env var is unset (e.g. local dev), the gate is disabled.
 */
export const config = {
  matcher: ["/((?!login|api/login|_next/static|_next/image|favicon.ico).*)"],
};

export async function middleware(req: NextRequest) {
  const pw = process.env.DASHBOARD_PASSWORD;
  if (!pw) return NextResponse.next(); // protection disabled

  const token = req.cookies.get("wul_auth")?.value;
  const expected = await sha256hex(pw);
  if (token && timingSafeEqual(token, expected)) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(url);
}

async function sha256hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
