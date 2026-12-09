import type { Metadata } from "next";
import NaverLoginComplete from "./naver-login-complete";

export const metadata: Metadata = {
  title: "네이버 로그인 | 리셋 재범방지교육센터",
  robots: { index: false, follow: false, nocache: true },
};

export default function NaverLoginPage() {
  return <NaverLoginComplete />;
}
