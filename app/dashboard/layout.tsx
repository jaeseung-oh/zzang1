import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "마이페이지 | 리셋 재범방지교육센터",
  description: "수강 현황, 수료증, 제공자료를 확인하는 회원 전용 마이페이지입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
