"use client";

export function LogoutButton() {
  return (
    <button
      type="button"
      className="linkbtn"
      onClick={async () => {
        await fetch("/api/logout", { method: "POST" });
        window.location.href = "/";
      }}
    >
      로그아웃
    </button>
  );
}
