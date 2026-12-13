import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "종강파티 설문 · imimms",
  description: "imimms 15기 종강파티 사전 설문",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
