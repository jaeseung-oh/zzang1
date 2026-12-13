import type { Metadata } from "next";

// Member-only or utility page: kept out of search, with its own title so it never repeats the site default.
export const metadata: Metadata = {
  title: "수용자교육 결제 | 리셋 재범방지교육센터",
  description: "수용자 서면 재범방지교육 신청 내용을 확인하고 결제하는 화면입니다.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
