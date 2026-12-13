// POST /api/login { userId } → 검수용 샘플 로그인 (DEMO_LOGIN=1일 때만)
import { NextResponse } from "next/server";
import { SESSION_COOKIE, demoLoginEnabled, encodeSession } from "@/lib/auth";
import { isMember } from "@/data/members";

export async function POST(req: Request) {
  if (!demoLoginEnabled()) return NextResponse.json({ error: "샘플 로그인이 꺼져 있어요." }, { status: 404 });
  const body = (await req.json().catch(() => null)) as { userId?: unknown } | null;
  const userId = typeof body?.userId === "string" ? body.userId : "";
  if (!isMember(userId)) return NextResponse.json({ error: "참석자 명단에 없는 이름이에요." }, { status: 400 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, encodeSession(userId), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 14,
  });
  return res;
}
