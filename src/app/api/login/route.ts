import { NextResponse } from "next/server";
import { createHash } from "crypto";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const pw = process.env.DASHBOARD_PASSWORD;
  if (!pw) {
    return NextResponse.json({ ok: true, note: "protection disabled" });
  }
  let password = "";
  try {
    ({ password } = await req.json());
  } catch {
    /* ignore */
  }
  if (password !== pw) {
    return NextResponse.json({ ok: false, error: "비밀번호가 올바르지 않습니다." }, { status: 401 });
  }
  const token = createHash("sha256").update(pw).digest("hex");
  const res = NextResponse.json({ ok: true });
  res.cookies.set("wul_auth", token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
  return res;
}
