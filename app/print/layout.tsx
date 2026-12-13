import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "성찰일지 인쇄 | 리셋 재범방지교육센터",
  description: "회원이 작성한 매일 성찰일지를 인쇄하는 회원 전용 화면입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
