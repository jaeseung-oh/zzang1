import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "관리자 | 리셋 재범방지교육센터",
  description: "리셋 재범방지교육센터 관리자 전용 화면입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin-area">{children}</div>;
}
