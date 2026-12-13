"use client";

// 검수용 샘플 로그인. imimms 로그인과 연동하면 이 화면 대신 imimms 로그인 페이지로 보낸다.
import { useState } from "react";
import type { Member } from "@/data/members";

export function LoginPicker({ members, adminId }: { members: Member[]; adminId: string }) {
  const [id, setId] = useState("");
  const [error, setError] = useState("");

  async function login() {
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userId: id }),
    });
    if (res.ok) window.location.reload();
    else setError((await res.json().catch(() => ({}))).error ?? "로그인하지 못했어요.");
  }

  return (
    <main className="login">
      <div className="q">
        <span className="q-t">이름을 골라 주세요</span>
        <span className="q-s">검수용 샘플 로그인이에요. 실제 서비스에서는 imimms 계정으로 로그인해요.</span>
        <select className="sel" value={id} onChange={(e) => setId(e.target.value)} aria-label="이름 선택">
          <option value="">이름 선택</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.name}{m.id === adminId ? " (관리자)" : ""}</option>
          ))}
        </select>
        <button type="button" className="submit" disabled={!id} onClick={login}>시작하기</button>
        {error && <p className="status err">{error}</p>}
      </div>
    </main>
  );
}
