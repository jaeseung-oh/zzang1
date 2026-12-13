import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "회원 제공자료 | 리셋 재범방지교육센터",
  description: "재발방지계획서·실천계획서·서약서를 작성하고 인쇄하는 회원 전용 제공자료 화면입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
