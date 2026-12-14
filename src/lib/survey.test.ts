// 실행: pnpm test
import assert from "node:assert/strict";
import { MemoryStore } from "./store";
import { SurveyError, getAdminData, getMySurvey, parseSubmit, submitSurvey } from "./survey";

const base = (o: Record<string, unknown> = {}) => ({
  exp: { tags: [], text: "" }, trait: { tags: [], text: "" }, tmi: "", give: null, car: null, meet: [],
  stats: {}, statsAnon: true, questions: [], ...o,
});

async function rejects(p: Promise<unknown> | (() => unknown), msg: RegExp) {
  await assert.rejects(async () => (typeof p === "function" ? p() : p), (e) => e instanceof SurveyError && msg.test(e.message));
}

(async () => {
  const store = new MemoryStore();

  // 입력 검증
  await rejects(() => parseSubmit(base({ questions: [{ to: "박세영", q: "" }] }), "김주석"), /함께 입력/);
  await rejects(() => parseSubmit(base({ questions: [{ to: "김주석", q: "나에게?" }] }), "김주석"), /다시 골라/);
  await rejects(() => parseSubmit(base({ questions: [{ to: "없는사람", q: "?" }] }), "김주석"), /다시 골라/);
  await rejects(() => parseSubmit(base({ car: { status: "drive", seats: "9" } }), "김주석"), /인원/);
  await rejects(() => parseSubmit(base({ give: { status: "yes", tags: [], text: "" } }), "김주석"), /기증할 물건/);
  await rejects(submitSurvey(store, "김주석", parseSubmit(base(), "김주석")), /하나 이상/);
  await rejects(submitSurvey(store, "외부인", parseSubmit(base({ tmi: "x" }), "외부인")), /명단/);
  const cleaned = parseSubmit(base({ exp: { tags: ["모델 활동", "가짜 태그"], text: "x".repeat(500) }, questions: [{ to: "박세영", q: "q".repeat(120) }] }), "김주석");
  assert.deepEqual(cleaned.exp.tags, ["모델 활동"]);
  assert.equal(cleaned.exp.text.length, 300);
  assert.equal(cleaned.questions[0].q.length, 80);
  // 친해지고 싶은 사람: 명단 밖·본인·중복·문자열 아닌 값은 버린다
  const meetOnly = parseSubmit(base({ meet: ["박세영", "김주석", "없는사람", "박세영", 3, "이승우"] }), "김주석");
  assert.deepEqual(meetOnly.meet, ["박세영", "이승우"]);
  assert.deepEqual(parseSubmit(base({ meet: "박세영" }), "김주석").meet, []);

  // 김주석: 기명 + 익명 통계 + 무기명 질문 2개
  await submitSurvey(store, "김주석", parseSubmit(base({
    tmi: "첫사랑과 결혼", give: { status: "yes", tags: ["와인"], text: "레드 와인 1병", how: "파티 당일 직접 가져오기" },
    car: { status: "drive", seats: "3" }, stats: { blood: "A형", married: "기혼" }, statsAnon: true,
    questions: [{ to: "박세영", q: "영화 추천해 주세요" }, { to: "이승우", q: "취미가 뭐예요?" }],
  }), "김주석"));

  let raw = await store.read();
  const mine = raw.responses.find((r) => r.userId === "김주석")!;
  assert.equal(mine.stats, null, "익명 통계는 기명 응답에 남지 않음");
  assert.equal(mine.statsAnonSubmitted, true);
  assert.equal(mine.questionsSent, 2);
  assert.equal(raw.anonStats.length, 1);
  assert.ok(!JSON.stringify(raw.anonStats).includes("김주석"), "익명 통계에 응답자 정보 없음");
  assert.ok(!JSON.stringify(raw.questions).includes("김주석"), "질문에 질문자 정보 없음");
  assert.ok(raw.questions.every((q) => /^\d{4}-\d{2}-\d{2}$/.test(q.createdAt)), "질문 시각은 날짜까지만");

  // 다시 제출: 기명은 덮어쓰고, 익명 통계는 추가되지 않으며, 질문 한도는 누적
  await submitSurvey(store, "김주석", parseSubmit(base({ tmi: "수정된 TMI", stats: { blood: "B형" }, questions: [{ to: "박세영", q: "a" }, { to: "박세영", q: "b" }, { to: "박세영", q: "c" }] }), "김주석"));
  raw = await store.read();
  assert.equal(raw.responses.length, 1);
  assert.equal(raw.responses[0].tmi, "수정된 TMI");
  assert.equal(raw.anonStats.length, 1);
  assert.equal(raw.anonStats[0].stats.blood, "A형");
  assert.equal((await getMySurvey(store, "김주석")).questionsLeft, 0);
  await rejects(submitSurvey(store, "김주석", parseSubmit(base({ questions: [{ to: "박세영", q: "d" }] }), "김주석")), /5개까지/);

  // 이승우: 통계 기명 제출 후 익명으로 전환
  await submitSurvey(store, "이승우", parseSubmit(base({ stats: { blood: "O형" }, statsAnon: false, car: { status: "drive", seats: "6" } }), "이승우"));
  assert.equal((await store.read()).responses.find((r) => r.userId === "이승우")!.stats!.blood, "O형");
  await submitSurvey(store, "이승우", parseSubmit(base({ stats: { blood: "O형" }, statsAnon: true }), "이승우"));
  raw = await store.read();
  assert.equal(raw.responses.find((r) => r.userId === "이승우")!.stats, null);
  assert.equal(raw.anonStats.length, 2);

  // 친해지고 싶은 사람만 골라도 제출되고, 다시 내면 덮어쓴다
  await submitSurvey(store, "박세영", parseSubmit(base({ meet: ["김주석", "이승우"] }), "박세영"));
  await submitSurvey(store, "김주석", parseSubmit(base({ tmi: "수정된 TMI", meet: ["박세영"] }), "김주석"));
  await submitSurvey(store, "박세영", parseSubmit(base({ meet: ["김주석", "이승우", "김재형"] }), "박세영"));
  assert.deepEqual((await getMySurvey(store, "박세영")).response!.meet, ["김주석", "이승우", "김재형"]);
  // 이 문항이 생기기 전에 제출된 응답(meet 없음)도 빈 목록으로 읽힌다
  await store.update((d) => { delete (d.responses.find((r) => r.userId === "이승우") as { meet?: string[] }).meet; });
  assert.deepEqual((await getMySurvey(store, "이승우")).response!.meet, []);

  // 관리자 집계
  const admin = await getAdminData(store);
  const blood = admin.statCounts.find((s) => s.key === "blood")!;
  assert.equal(blood.counts.find((c) => c.option === "A형")!.count, 1);
  assert.equal(blood.counts.find((c) => c.option === "O형")!.count, 1, "기명→익명 전환 시 중복 집계 없음");
  assert.equal(admin.questions.find((g) => g.to === "박세영")!.list.length, 4);
  assert.equal(admin.questionCount, 5);
  assert.equal(admin.memberCount, 57);
  assert.deepEqual(admin.meet.mutual, [["김주석", "박세영"]], "서로 고른 사이는 한 쌍만");
  assert.deepEqual(admin.meet.wanted.find((w) => w.to === "김주석"), { to: "김주석", from: ["박세영"] });
  assert.equal(admin.meet.wanted.find((w) => w.to === "이승우")!.from.length, 1);
  assert.ok(admin.responses.every((r) => Array.isArray(r.meet)));

  console.log("✓ 모든 테스트 통과");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
