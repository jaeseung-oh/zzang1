import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "수료증 발급 | 리셋 재범방지교육센터",
  description: "수료요건을 충족한 회원이 본인 수료증을 확인하고 발급하는 회원 전용 화면입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
