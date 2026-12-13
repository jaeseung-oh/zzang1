import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "내부 문서 | 리셋 재범방지교육센터",
  description: "리셋 재범방지교육센터 내부 운영 문서입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
