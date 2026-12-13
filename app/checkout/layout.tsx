import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "주문 확인 | 리셋 재범방지교육센터",
  description: "선택한 온라인 재범방지교육 과정의 주문 내용을 확인하는 화면입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
