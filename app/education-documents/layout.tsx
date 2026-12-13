import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "제공자료 페이지 이동 | 리셋 재범방지교육센터",
  description: "기존 작성자료 주소에서 회원 제공자료 화면으로 이동하는 안내 페이지입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
