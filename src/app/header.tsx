import Link from "next/link";
import { LogoutButton } from "./logout-button";

interface Props {
  user: string | null;
  admin: boolean;
  active: "form" | "admin";
}

export function Header({ user, admin, active }: Props) {
  return (
    <>
      <div className="confetti" aria-hidden="true" />
      <div className="wrap">
        <header className="bar">
          <div className="logo">imimms<span>.</span></div>
          {user && (
            <div className="me">
              <span id="whoami"><b>{user}</b> 님으로 응답 중</span>
              <LogoutButton />
            </div>
          )}
        </header>
        <section className="hero">
          <h1>종강파티 설문</h1>
          <p>한 학기 동안 수고 많으셨어요. 파티에서 함께 볼 Fun Fact, 나눠 줄 경품과 카풀 여부, 그리고 동기에게 궁금한 질문을 남겨 주세요. 모르는 항목은 비워 둬도 괜찮아요.</p>
        </section>
        {user && (
          <nav className="tabs">
            <Link className="tab" href="/" aria-current={active === "form" ? "page" : undefined}>설문 응답</Link>
            {admin && (
              <Link className="tab" href="/admin" aria-current={active === "admin" ? "page" : undefined}>
                응답 목록 <span className="lock">관리자</span>
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
