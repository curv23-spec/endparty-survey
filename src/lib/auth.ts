// 로그인 세션.
// TODO(imimms 연동): imimms의 실제 로그인 세션에서 사용자 이름(또는 ID)을 꺼내도록 getCurrentUser()만 바꾸면 된다.
// 지금은 검수용으로, DEMO_LOGIN=1일 때 이름을 골라 로그인하는 서명된 쿠키 세션을 쓴다.

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ADMIN_ID, isMember } from "@/data/members";

const COOKIE = "es_session";

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET 환경 변수를 16자 이상으로 설정해 주세요.");
  return s;
}

const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");

export function encodeSession(userId: string): string {
  const v = Buffer.from(userId, "utf8").toString("base64url");
  return `${v}.${sign(v)}`;
}

export function decodeSession(token: string | undefined): string | null {
  if (!token) return null;
  const [v, mac] = token.split(".");
  if (!v || !mac) return null;
  const expected = Buffer.from(sign(v));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const userId = Buffer.from(v, "base64url").toString("utf8");
  return isMember(userId) ? userId : null;
}

export async function getCurrentUser(): Promise<string | null> {
  const jar = await cookies();
  return decodeSession(jar.get(COOKIE)?.value);
}

export const isAdmin = (userId: string | null) => userId === ADMIN_ID;
export const demoLoginEnabled = () => process.env.DEMO_LOGIN === "1";

export const SESSION_COOKIE = COOKIE;
