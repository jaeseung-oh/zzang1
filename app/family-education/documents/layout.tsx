import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "가족교육 작성 참고자료 | 리셋 재범방지교육센터",
  description: "가족참여형 재범방지교육 수강 회원에게 제공되는 탄원서·실천계획 작성 참고자료입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
