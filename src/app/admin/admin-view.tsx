"use client";

import { useState } from "react";
import { STAT_QUESTIONS } from "@/data/questions";
import type { AdminData } from "@/lib/survey";
import type { NamedResponse, TaggedAnswer } from "@/lib/types";

type View = "by-user" | "stats" | "questions" | "give" | "car" | "meet";
const VIEWS: [View, string][] = [
  ["by-user", "응답자별"], ["stats", "통계"], ["questions", "받은 질문"], ["give", "경품 기증"], ["car", "카풀"], ["meet", "친해지고 싶은 사람"],
];

const fmt = (iso: string) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
const answer = (a: TaggedAnswer) => [a.tags.join(", "), a.text].filter(Boolean).join(" — ");
const byName = (a: NamedResponse, b: NamedResponse) => a.userId.localeCompare(b.userId, "ko");

function Bars({ rows }: { rows: { label: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <>
      {rows.map((r) => (
        <div className="br" key={r.label}>
          <span>{r.label}</span>
          <span className="tr"><span className="fl" style={{ width: `${(r.n / max) * 100}%`, display: "block" }} /></span>
          <span className="n">{r.n}명</span>
        </div>
      ))}
    </>
  );
}

function Dl({ items }: { items: [string, string][] }) {
  const shown = items.filter(([, v]) => v);
  return <dl>{shown.length ? shown.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>) : <div><dd>답변 없음</dd></div>}</dl>;
}

export function AdminView({ data }: { data: AdminData }) {
  const [view, setView] = useState<View>("by-user");
  const [copied, setCopied] = useState("CSV 복사");
  const { responses } = data;

  async function copyCsv() {
    const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const row = (cells: unknown[]) => cells.map(q).join(",");
    const out = [row(["응답자", "제출시각", "특별한 경험·능력", "특별한 점·가족", "TMI", "경품 기증", "경품 종류", "경품 설명", "전달 방법", "카풀", "태울 수 있는 인원", "친해지고 싶은 사람", ...STAT_QUESTIONS.map((s) => s.title)])];
    for (const r of [...responses].sort(byName)) {
      out.push(row([
        r.userId, fmt(r.updatedAt), answer(r.exp), answer(r.trait), r.tmi,
        r.give ? (r.give.status === "yes" ? "있어요" : "어려움") : "", r.give?.tags.join(", "), r.give?.text, r.give?.how,
        r.car ? (r.car.status === "drive" ? "운전 가능" : "어려움") : "", r.car?.seats ? `${r.car.seats}명` : "", r.meet.join(", "),
        ...STAT_QUESTIONS.map((s) => (r.statsAnonSubmitted ? "익명" : r.stats?.[s.key] ?? "")),
      ]));
    }
    out.push("", row(["받는 사람", "질문 (무기명)"]));
    for (const g of data.questions) for (const x of g.list) out.push(row([g.to, x]));
    try {
      await navigator.clipboard.writeText(out.join("\n"));
      setCopied("복사됨");
    } catch {
      setCopied("복사 실패");
    }
    setTimeout(() => setCopied("CSV 복사"), 1600);
  }

  const empty = (msg: string) => <div className="empty">{msg}</div>;
  let body: React.ReactNode;

  if (view === "by-user") {
    body = responses.length ? responses.map((r) => (
      <article className="card" key={r.userId}>
        <h3>{r.userId}</h3>
        <div className="when">{fmt(r.updatedAt)} 제출</div>
        <Dl items={[
          ["특별한 경험·능력", answer(r.exp)],
          ["특별한 점·가족", answer(r.trait)],
          ["TMI", r.tmi],
          ["친해지고 싶은 사람", r.meet.join(", ")],
          ["통계 항목", r.statsAnonSubmitted ? "익명으로 제출" : STAT_QUESTIONS.map((s) => r.stats?.[s.key]).filter(Boolean).join(" · ")],
        ]} />
      </article>
    )) : empty("아직 제출된 응답이 없어요.");
  } else if (view === "stats") {
    body = data.statCounts.map((s) => (
      <article className="card" key={s.key}>
        <h3>{s.title}</h3>
        <div className="when">{s.counts.reduce((a, c) => a + c.count, 0)}명 응답</div>
        <Bars rows={s.counts.map((c) => ({ label: c.option, n: c.count }))} />
      </article>
    ));
  } else if (view === "questions") {
    body = data.questions.length ? data.questions.map((g) => (
      <article className="card" key={g.to}>
        <h3>{g.to} <span className="when">· 받은 질문 {g.list.length}개</span></h3>
        <ul className="qs">{g.list.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </article>
    )) : empty("아직 질문이 없어요.");
  } else if (view === "give") {
    const givers = responses.filter((r) => r.give?.status === "yes").sort(byName);
    const tagRows = [...new Set(givers.flatMap((r) => r.give!.tags))].map((t) => ({ label: t, n: givers.filter((r) => r.give!.tags.includes(t)).length }));
    body = givers.length ? (
      <>
        {tagRows.length > 0 && (
          <article className="card"><h3>종류별</h3><div className="when">기증 가능 {givers.length}명</div><Bars rows={tagRows} /></article>
        )}
        {givers.map((r) => (
          <article className="card" key={r.userId}>
            <h3>{r.userId}</h3>
            <div className="when">{fmt(r.updatedAt)} 제출</div>
            <Dl items={[["종류", r.give!.tags.join(", ")], ["물건", r.give!.text], ["전달 방법", r.give!.how]]} />
          </article>
        ))}
      </>
    ) : empty("아직 기증 의사를 남긴 사람이 없어요.");
  } else if (view === "meet") {
    const pickers = responses.filter((r) => r.meet.length).sort(byName);
    body = pickers.length ? (
      <>
        <article className="card">
          <h3>서로 고른 사이 <span className="when">· {data.meet.mutual.length}쌍</span></h3>
          {data.meet.mutual.length ? (
            <ul className="qs">{data.meet.mutual.map(([a, b]) => <li key={`${a}-${b}`}><b>{a}</b> ↔ <b>{b}</b></li>)}</ul>
          ) : <div className="when">아직 서로 고른 사람이 없어요.</div>}
        </article>
        <article className="card">
          <h3>많이 고른 사람 순 <span className="when">· {data.meet.wanted.length}명</span></h3>
          <ul className="qs">{data.meet.wanted.map((w) => (
            <li key={w.to}><b>{w.to}</b> <span className="tag">{w.from.length}명</span>{w.from.join(", ")}</li>
          ))}</ul>
        </article>
        <article className="card">
          <h3>응답자별 <span className="when">· {pickers.length}명 응답</span></h3>
          <ul className="qs">{pickers.map((r) => (
            <li key={r.userId}><b>{r.userId}</b> <span className="tag">{r.meet.length}명</span>{r.meet.join(", ")}</li>
          ))}</ul>
        </article>
      </>
    ) : empty("아직 친해지고 싶은 사람을 고른 응답이 없어요.");
  } else {
    const drivers = responses.filter((r) => r.car?.status === "drive").sort(byName);
    const seats = drivers.reduce((n, r) => n + Number(r.car!.seats || 0), 0);
    body = drivers.length ? (
      <article className="card">
        <h3>차량 지원 가능 <span className="when">{drivers.length}명 · 태울 수 있는 좌석 {seats}석</span></h3>
        <ul className="qs">{drivers.map((r) => <li key={r.userId}><b>{r.userId}</b> <span className="tag">{r.car!.seats}명 탑승</span></li>)}</ul>
      </article>
    ) : empty("아직 차량 지원 응답이 없어요.");
  }

  return (
    <main className="wrap admin">
      <div className="adm-top">
        <div className="seg" role="group" aria-label="보기 방식">
          {VIEWS.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{label}</button>
          ))}
        </div>
        <button className="ghost" type="button" onClick={copyCsv}>{copied}</button>
      </div>
      <div className="stats">
        <span><b>{responses.length}</b>명 응답</span>
        <span><b>{data.memberCount - responses.length}</b>명 미응답</span>
        <span><b>{data.questionCount}</b>개 질문</span>
      </div>
      {body}
    </main>
  );
}
