// GET  /api/survey  → 내 기명 응답과 남은 질문 수
// POST /api/survey  → 설문 제출 (기명 응답은 덮어쓰고, 익명 통계·무기명 질문은 분리해 추가)
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { SurveyError, getMySurvey, parseSubmit, submitSurvey } from "@/lib/survey";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  return NextResponse.json(await getMySurvey(getStore(), user));
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  const body = await req.json().catch(() => null);
  try {
    const input = parseSubmit(body, user);
    return NextResponse.json(await submitSurvey(getStore(), user, input));
  } catch (e) {
    if (e instanceof SurveyError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
