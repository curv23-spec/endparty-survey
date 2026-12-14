// 설문 규칙: 입력 검증, 저장, 관리자용 집계.
// 익명 통계와 무기명 질문은 응답자 ID와 분리해 저장하므로, 저장소를 직접 열어도 누가 썼는지 알 수 없다.

import { randomUUID } from "node:crypto";
import { MEMBERS, isMember } from "@/data/members";
import { EXP_TAGS, GIVE_HOW, GIVE_TAGS, LIMITS, SEAT_OPTIONS, STAT_QUESTIONS, TRAIT_TAGS } from "@/data/questions";
import type { SurveyStore } from "./store";
import type { AnonQuestion, Car, Give, MySurvey, NamedResponse, Stats, SubmitInput, TaggedAnswer } from "./types";

export class SurveyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SurveyError";
  }
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const tags = (v: unknown, allowed: string[]) =>
  Array.isArray(v) ? [...new Set(v.filter((t): t is string => typeof t === "string" && allowed.includes(t)))] : [];

function tagged(v: unknown, allowed: string[]): TaggedAnswer {
  const o = (v ?? {}) as Record<string, unknown>;
  return { tags: tags(o.tags, allowed), text: str(o.text, LIMITS.text) };
}

function parseGive(v: unknown): Give | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (o.status === "no") return { status: "no", tags: [], text: "", how: "" };
  if (o.status !== "yes") return null;
  const give: Give = {
    status: "yes",
    tags: tags(o.tags, GIVE_TAGS),
    text: str(o.text, LIMITS.giveText),
    how: GIVE_HOW.includes(o.how as string) ? (o.how as string) : "",
  };
  if (!give.tags.length && !give.text) throw new SurveyError("기증할 물건의 종류나 설명을 알려 주세요.");
  return give;
}

function parseCar(v: unknown): Car | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (o.status === "none") return { status: "none", seats: "" };
  if (o.status !== "drive") return null;
  if (!SEAT_OPTIONS.includes(o.seats as string)) throw new SurveyError("카풀로 태울 수 있는 인원을 골라 주세요.");
  return { status: "drive", seats: o.seats as string };
}

/** 친해지고 싶은 사람: 명단에 있는 참석자만, 본인은 빼고, 중복 없이 남긴다. */
function parseMeet(v: unknown, userId: string): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((id): id is string => typeof id === "string" && id !== userId && isMember(id)))];
}

function parseStats(v: unknown): Stats {
  const o = (v ?? {}) as Record<string, unknown>;
  const out: Stats = {};
  for (const q of STAT_QUESTIONS) {
    if (q.options.includes(o[q.key] as string)) out[q.key] = o[q.key] as string;
  }
  return out;
}

/** 요청 본문을 검증해 안전한 값만 남긴다. */
export function parseSubmit(body: unknown, userId: string): SubmitInput {
  const o = (body ?? {}) as Record<string, unknown>;
  const questions = Array.isArray(o.questions) ? o.questions : [];
  const parsedQ = questions.map((x) => {
    const q = (x ?? {}) as Record<string, unknown>;
    return { to: typeof q.to === "string" ? q.to : "", q: str(q.q, LIMITS.question) };
  });
  if (parsedQ.some((q) => (q.to && !q.q) || (!q.to && q.q))) throw new SurveyError("질문할 참석자와 질문을 함께 입력해 주세요.");
  const clean = parsedQ.filter((q) => q.to && q.q);
  if (clean.some((q) => !isMember(q.to) || q.to === userId)) throw new SurveyError("질문할 참석자를 다시 골라 주세요.");

  return {
    exp: tagged(o.exp, EXP_TAGS),
    trait: tagged(o.trait, TRAIT_TAGS),
    tmi: str(o.tmi, LIMITS.text),
    give: parseGive(o.give),
    car: parseCar(o.car),
    meet: parseMeet(o.meet, userId),
    stats: parseStats(o.stats),
    statsAnon: o.statsAnon !== false,
    questions: clean,
  };
}

const hasStats = (s: Stats | null | undefined) => !!s && Object.keys(s).length > 0;

export async function submitSurvey(store: SurveyStore, userId: string, input: SubmitInput): Promise<MySurvey> {
  if (!isMember(userId)) throw new SurveyError("참석자 명단에 없는 계정이에요.");
  return store.update((data) => {
    const prev = data.responses.find((r) => r.userId === userId);
    const sent = prev?.questionsSent ?? 0;
    if (sent + input.questions.length > LIMITS.questionsPerUser) {
      throw new SurveyError(`질문은 모두 합쳐 ${LIMITS.questionsPerUser}개까지 남길 수 있어요. 남은 개수: ${LIMITS.questionsPerUser - sent}개`);
    }

    let stats: Stats | null = prev?.stats ?? null;
    let statsAnonSubmitted = prev?.statsAnonSubmitted ?? false;
    const newAnonStats = hasStats(input.stats) && input.statsAnon && !statsAnonSubmitted;
    if (hasStats(input.stats) && !statsAnonSubmitted) {
      if (input.statsAnon) {
        stats = null; // 기명으로 냈던 값은 지우고 익명으로 옮긴다
        statsAnonSubmitted = true;
      } else {
        stats = input.stats;
      }
    }

    const nothing =
      !input.exp.tags.length && !input.exp.text && !input.trait.tags.length && !input.trait.text && !input.tmi &&
      !input.give && !input.car && !input.meet.length && !hasStats(input.stats) && !input.questions.length;
    if (nothing && !prev) throw new SurveyError("하나 이상 답하거나 질문을 남겨 주세요.");

    const now = new Date().toISOString();
    const next: NamedResponse = {
      userId,
      exp: input.exp,
      trait: input.trait,
      tmi: input.tmi,
      give: input.give,
      car: input.car,
      meet: input.meet,
      stats,
      statsAnonSubmitted,
      questionsSent: sent + input.questions.length,
      updatedAt: now,
    };
    data.responses = [...data.responses.filter((r) => r.userId !== userId), next];
    if (newAnonStats) data.anonStats.push({ id: randomUUID(), stats: input.stats, createdAt: now });
    // 질문 순서로 질문자를 추측하지 못하도록 시각은 날짜까지만 남긴다
    const day = now.slice(0, 10);
    data.questions.push(...input.questions.map((q): AnonQuestion => ({ id: randomUUID(), to: q.to, q: q.q, createdAt: day })));

    return { response: next, questionsLeft: LIMITS.questionsPerUser - next.questionsSent };
  });
}

export async function getMySurvey(store: SurveyStore, userId: string): Promise<MySurvey> {
  const data = await store.read();
  const found = data.responses.find((r) => r.userId === userId);
  // 이 문항이 생기기 전에 제출한 응답에는 meet가 없다
  const response = found ? { ...found, meet: found.meet ?? [] } : null;
  return { response, questionsLeft: LIMITS.questionsPerUser - (response?.questionsSent ?? 0) };
}

/** 관리자 화면용 데이터. 질문은 받는 사람별로 묶고, 섞어서 순서 정보를 없앤다. */
export async function getAdminData(store: SurveyStore) {
  const data = await store.read();
  const statCounts = STAT_QUESTIONS.map((q) => ({
    key: q.key,
    title: q.title,
    counts: q.options.map((o) => ({
      option: o,
      count:
        data.anonStats.filter((a) => a.stats[q.key] === o).length +
        data.responses.filter((r) => r.stats?.[q.key] === o).length,
    })),
  }));
  const byTarget = new Map<string, string[]>();
  for (const q of data.questions) {
    if (!byTarget.has(q.to)) byTarget.set(q.to, []);
    byTarget.get(q.to)!.push(q.q);
  }
  const questions = [...byTarget.entries()]
    .map(([to, list]) => ({ to, list: shuffle(list) }))
    .sort((a, b) => b.list.length - a.list.length || a.to.localeCompare(b.to, "ko"));

  const responses = data.responses.map((r) => ({ ...r, meet: r.meet ?? [] }));
  const picks = new Map(responses.map((r) => [r.userId, r.meet]));
  // 받는 사람별로 누가 골랐는지
  const wantedBy = new Map<string, string[]>();
  for (const r of responses) {
    for (const t of r.meet) {
      if (!wantedBy.has(t)) wantedBy.set(t, []);
      wantedBy.get(t)!.push(r.userId);
    }
  }
  const ko = (a: string, b: string) => a.localeCompare(b, "ko");
  const meet = {
    wanted: [...wantedBy.entries()]
      .map(([to, from]) => ({ to, from: from.sort(ko) }))
      .sort((a, b) => b.from.length - a.from.length || ko(a.to, b.to)),
    // 서로를 고른 두 사람 (한 쌍은 한 번만)
    mutual: responses
      .flatMap((r) => r.meet.filter((t) => ko(r.userId, t) < 0 && picks.get(t)?.includes(r.userId)).map((t) => [r.userId, t] as [string, string]))
      .sort((a, b) => ko(a[0], b[0]) || ko(a[1], b[1])),
  };

  return {
    memberCount: MEMBERS.length,
    responses: responses.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    meet,
    statCounts,
    questions,
    questionCount: data.questions.length,
  };
}

export type AdminData = Awaited<ReturnType<typeof getAdminData>>;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
