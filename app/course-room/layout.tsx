import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "강의실 | 리셋 재범방지교육센터",
  description: "수강 중인 회원이 강의를 시청하고 진도를 확인하는 회원 전용 강의실입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
