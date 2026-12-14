"use client";

import { useState } from "react";
import type { Member } from "@/data/members";
import { EXP_TAGS, GIVE_HOW, GIVE_TAGS, LIMITS, SEAT_OPTIONS, STAT_QUESTIONS, TRAIT_TAGS } from "@/data/questions";
import type { Car, Give, MySurvey, Stats, TaggedAnswer } from "@/lib/types";

function Tags({ all, value, onChange }: { all: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="tags">
      {all.map((t) => (
        <button key={t} type="button" className="tg" aria-pressed={value.includes(t)} onClick={() => onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t])}>{t}</button>
      ))}
    </div>
  );
}

/** 다시 누르면 선택이 풀리는 라디오 묶음 */
function Choice({ name, options, value, onChange, labels }: {
    name: string; options: string[]; value: string; onChange: (v: string) => void; labels?: Record<string, string>;
  }) {
  return (
    <div className="opts" role="radiogroup">
      {options.map((o) => (
        <label key={o}>
          <input type="radio" name={name} value={o} checked={value === o} onChange={() => {}} onClick={() => onChange(value === o ? "" : o)} />
          <span>{labels?.[o] ?? o}</span>
        </label>
      ))}
    </div>
  );
}

/** 참석자를 여러 명 고르는 칩 목록. 이름으로 걸러 볼 수 있다. */
function MemberPicker({ members, value, onChange }: { members: Member[]; value: string[]; onChange: (v: string[]) => void }) {
  const [find, setFind] = useState("");
  const shown = members.filter((m) => m.name.includes(find.trim()));
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? id;
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <>
      <input type="text" className="find" value={find} onChange={(e) => setFind(e.target.value)} placeholder="이름으로 찾기" aria-label="참석자 이름으로 찾기" />
      <div className="tags" role="group" aria-label="참석자 목록">
        {shown.map((m) => (
          <button key={m.id} type="button" className="tg" aria-pressed={value.includes(m.id)} onClick={() => toggle(m.id)}>{m.name}</button>
        ))}
        {!shown.length && <span className="q-s">찾는 이름이 없어요.</span>}
      </div>
      <p className="picked" aria-live="polite">
        {value.length ? <>고른 사람 <b>{value.length}명</b> · {value.map(nameOf).join(", ")}</> : "아직 고른 사람이 없어요."}
      </p>
    </>
  );
}

type Ask = { to: string; q: string };
const emptyAsk = (): Ask => ({ to: "", q: "" });

interface Props {
  me: string;
  members: Member[];
  initial: MySurvey;
}

export function SurveyForm({ members, initial }: Props) {
  const r = initial.response;
  const [exp, setExp] = useState<TaggedAnswer>(r?.exp ?? { tags: [], text: "" });
  const [trait, setTrait] = useState<TaggedAnswer>(r?.trait ?? { tags: [], text: "" });
  const [tmi, setTmi] = useState(r?.tmi ?? "");
  const [give, setGive] = useState<Give>(r?.give ?? { status: "" as Give["status"], tags: [], text: "", how: "" });
  const [car, setCar] = useState<Car>(r?.car ?? { status: "" as Car["status"], seats: "" });
  const [meet, setMeet] = useState<string[]>(r?.meet ?? []);
  const [stats, setStats] = useState<Stats>(r?.stats ?? {});
  const [anon, setAnon] = useState(r ? r.stats === null : true);
  const [anonDone, setAnonDone] = useState(r?.statsAnonSubmitted ?? false);
  const [left, setLeft] = useState(initial.questionsLeft);
  const [asks, setAsks] = useState<Ask[]>([emptyAsk()]);
  const [status, setStatus] = useState<{ msg: string; kind: "" | "ok" | "err" }>(
    r ? { msg: "이미 제출한 응답이 있어요. 다시 제출하면 기명 항목은 덮어써요.", kind: "" } : { msg: "", kind: "" },
  );
  const [busy, setBusy] = useState(false);

  const maxAsks = Math.min(left, LIMITS.questionsPerUser);

  async function submit() {
    setBusy(true);
    setStatus({ msg: "", kind: "" });
    try {
      const res = await fetch("/api/survey", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          exp, trait, tmi,
          give: give.status ? give : null,
          car: car.status ? car : null,
          meet,
          stats: anonDone ? {} : stats,
          statsAnon: anon,
          questions: asks.filter((a) => a.to || a.q.trim()),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "제출하지 못했어요.");
      const mine = data as MySurvey;
      setAnonDone(mine.response?.statsAnonSubmitted ?? false);
      if (mine.response?.statsAnonSubmitted) setStats({});
      setLeft(mine.questionsLeft);
      setAsks([emptyAsk()]);
      setStatus({ msg: "제출했어요. 고마워요!", kind: "ok" });
    } catch (e) {
      setStatus({ msg: (e as Error).message, kind: "err" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap">
      <div className="part">
        <div className="part-h"><h2>기명 질문</h2><span className="badge">이름과 함께 저장</span></div>
        <p className="part-p">로그인한 이름으로 저장되고, 관리자가 응답자별로 확인해요.</p>
      </div>

      <section className="sec">
        <div className="sec-h"><span className="num">1</span><h2>Fun Fact</h2></div>
        <p className="hint">해당하는 것을 누르거나 직접 적어 주세요. 없으면 넘어가도 돼요.</p>
        <div className="q">
          <span className="q-t">남들은 잘 모르는 나만의 특별한 경험이나 능력이 있나요?</span>
          <span className="q-s">해당하는 걸 모두 고르고, 자세한 이야기는 아래에 적어 주세요.</span>
          <Tags all={EXP_TAGS} value={exp.tags} onChange={(tags) => setExp({ ...exp, tags })} />
          <textarea maxLength={LIMITS.text} value={exp.text} onChange={(e) => setExp({ ...exp, text: e.target.value })} placeholder="예) 대학 때 잡지 모델로 두 번 촬영했어요" aria-label="특별한 경험이나 능력" />
        </div>
        <div className="q">
          <span className="q-t">나에게만 있는 특별한 점, 또는 특별한 가족이 있나요?</span>
          <span className="q-s">타고난 특징이나 가족 이야기 모두 좋아요.</span>
          <Tags all={TRAIT_TAGS} value={trait.tags} onChange={(tags) => setTrait({ ...trait, tags })} />
          <textarea maxLength={LIMITS.text} value={trait.text} onChange={(e) => setTrait({ ...trait, text: e.target.value })} placeholder="예) 일란성 쌍둥이라 학창 시절 선생님이 자주 헷갈리셨어요" aria-label="특별한 점이나 가족" />
        </div>
        <label className="q">
          <span className="q-t">그 밖에 동기들이 알면 재미있을 TMI를 하나 알려 주세요</span>
          <span className="q-s">주제는 자유예요.</span>
          <textarea maxLength={LIMITS.text} value={tmi} onChange={(e) => setTmi(e.target.value)} placeholder="예) 첫사랑과 결혼했어요 / 10년 장기연애를 해 봤어요" />
        </label>
      </section>

      <section className="sec">
        <div className="sec-h"><span className="num">2</span><h2>경품 기증</h2></div>
        <p className="hint">선물 받았는데 쓰지 못한 물건, 다른 사람에게 선물하고 싶은 물건이 있다면 종강파티 경품으로 나눠 주세요. 전혀 부담 갖지 않으셔도 돼요.</p>
        <div className="q">
          <span className="q-t" style={{ marginBottom: 10 }}>경품으로 기증할 수 있는 물건이 있나요?</span>
          <Choice name="give" options={["yes", "no"]} labels={{ yes: "네, 있어요", no: "이번엔 어려워요" }} value={give.status}
            onChange={(v) => setGive({ ...give, status: v as Give["status"] })} />
        </div>
        {give.status === "yes" && (
          <>
            <div className="q">
              <span className="q-t">어떤 종류인가요?</span>
              <span className="q-s">새 상품이나 미개봉이면 좋아요. 해당하는 걸 모두 골라 주세요.</span>
              <Tags all={GIVE_TAGS} value={give.tags} onChange={(tags) => setGive({ ...give, tags })} />
            </div>
            <label className="q">
              <span className="q-t">물건을 간단히 적어 주세요</span>
              <span className="q-s">브랜드, 용량, 개수 등을 알려 주시면 경품 구성에 도움이 돼요.</span>
              <textarea maxLength={LIMITS.giveText} value={give.text} onChange={(e) => setGive({ ...give, text: e.target.value })} placeholder="예) 레드 와인 1병(미개봉), 록시땅 핸드크림 30ml 2개" />
            </label>
            <div className="q">
              <span className="q-t" style={{ marginBottom: 10 }}>어떻게 전달해 주실 건가요?</span>
              <Choice name="how" options={GIVE_HOW} value={give.how} onChange={(how) => setGive({ ...give, how })} />
            </div>
          </>
        )}
      </section>

      <section className="sec">
        <div className="sec-h"><span className="num">3</span><h2>카풀</h2></div>
        <p className="hint">파티 장소까지 함께 이동할 수 있도록 카풀을 짜려고 해요.</p>
        <div className="q">
          <span className="q-t" style={{ marginBottom: 10 }}>차량을 지원해 운전해 주실 수 있나요?</span>
          <Choice name="car" options={["drive", "none"]} labels={{ drive: "네, 운전할 수 있어요", none: "이번엔 어려워요" }} value={car.status}
            onChange={(v) => setCar({ status: v as Car["status"], seats: v === "drive" ? car.seats : "" })} />
        </div>
        {car.status === "drive" && (
          <div className="q">
            <span className="q-t">운전자를 빼고 몇 명까지 태울 수 있나요?</span>
            <span className="q-s">짐이나 카시트 자리를 빼고 실제로 탈 수 있는 인원으로 골라 주세요.</span>
            <Choice name="seats" options={SEAT_OPTIONS} labels={Object.fromEntries(SEAT_OPTIONS.map((s) => [s, `${s}명`]))} value={car.seats}
              onChange={(seats) => setCar({ ...car, seats })} />
          </div>
        )}
      </section>

      <section className="sec">
        <div className="sec-h"><span className="num">4</span><h2>더 친해지고 싶은 사람</h2></div>
        <p className="hint">이번 학기에 이야기 나눌 기회가 많지 않았던 분이 있다면 알려 주세요. 없으면 넘어가도 돼요.</p>
        <div className="q">
          <span className="q-t">종강 전에 이야기를 더 나눠 보거나 친해지고 싶은 사람은 누구인가요?</span>
          <span className="q-s">이름을 눌러 골라 주세요. 여러 명 골라도 돼요. 고른 사람에게 알림이 가지는 않아요.</span>
          <MemberPicker members={members} value={meet} onChange={setMeet} />
        </div>
      </section>

      <div className="part anon">
        <div className="part-h"><h2>익명·무기명 질문</h2><span className="badge anon">이름 없이 집계·전달</span></div>
        <p className="part-p">누가 답했는지, 누가 물어봤는지 관리자도 볼 수 없어요.</p>
      </div>

      <section className="sec">
        <div className="sec-h"><span className="num anon">5</span><h2>재미로 보는 우리 기수 통계</h2></div>
        {anonDone ? (
          <div className="done">통계 항목은 익명으로 제출했어요. 익명 응답은 누가 냈는지 알 수 없어서 수정할 수 없어요.</div>
        ) : (
          <>
            <label className="anon-row">
              <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} />
              <span>통계 항목은 <b>익명으로 제출</b>해요. 관리자도 누가 답했는지 볼 수 없고 숫자로만 집계돼요. 익명으로 낸 뒤에는 수정할 수 없어요.</span>
            </label>
            {STAT_QUESTIONS.filter((q) => q.key === "order" || q.key === "blood").map((q) => (
              <div className="q" key={q.key}>
                <span className="q-t" style={{ marginBottom: 10 }}>{q.title}</span>
                <Choice name={q.key} options={q.options} value={stats[q.key] ?? ""} onChange={(v) => setStats({ ...stats, [q.key]: v || undefined })} />
              </div>
            ))}
            <div className="q">
              <span className="q-t" style={{ marginBottom: 10 }}>결혼과 자녀</span>
              {STAT_QUESTIONS.filter((q) => q.key === "married" || q.key === "kids").map((q) => (
                <div key={q.key}>
                  <div className="og">{q.title}</div>
                  <Choice name={q.key} options={q.options} value={stats[q.key] ?? ""} onChange={(v) => setStats({ ...stats, [q.key]: v || undefined })} />
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="sec">
        <div className="sec-h"><span className="num anon">6</span><h2>무엇이든 물어보세요!</h2></div>
        <div className="secret">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          <p><b>무기명 질문이에요.</b> 질문한 사람의 이름은 받는 사람에게도, 관리자에게도 보이지 않아요.</p>
        </div>
        <p className="hint" style={{ marginLeft: 0 }}>물어볼 참석자를 고르고 오른쪽에 {LIMITS.question}자 이내로 질문을 남겨요. 모두 합쳐 {LIMITS.questionsPerUser}개까지 남길 수 있고, 보낸 질문은 수정할 수 없어요.</p>
        {left <= 0 ? (
          <div className="done">질문 {LIMITS.questionsPerUser}개를 모두 보냈어요.</div>
        ) : (
          <>
            <p className="left">남은 질문 {left}개</p>
            {asks.map((a, i) => (
              <div className="ask" key={i}>
                <select className="sel" aria-label={`질문할 참석자 ${i + 1}`} value={a.to}
                  onChange={(e) => setAsks(asks.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)))}>
                  <option value="">참석자 선택</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                <div>
                  <input type="text" maxLength={LIMITS.question} value={a.q} placeholder="궁금한 걸 물어보세요" aria-label={`질문 ${i + 1}`}
                    onChange={(e) => setAsks(asks.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
                  <div className={`count${a.q.length >= LIMITS.question ? " full" : ""}`}>{a.q.length} / {LIMITS.question}</div>
                </div>
                <button className="del" type="button" aria-label={`질문 ${i + 1} 삭제`}
                  onClick={() => setAsks(asks.length > 1 ? asks.filter((_, j) => j !== i) : [emptyAsk()])}>×</button>
              </div>
            ))}
            <button className="add" type="button" disabled={asks.length >= maxAsks} onClick={() => setAsks([...asks, emptyAsk()])}>+ 질문 추가</button>
          </>
        )}
      </section>

      <div className="foot">
        <button className="submit" type="button" onClick={submit} disabled={busy}>{busy ? "제출 중…" : "제출하기"}</button>
        <span className={`status ${status.kind}`} role="status">{status.msg}</span>
      </div>
    </main>
  );
}
