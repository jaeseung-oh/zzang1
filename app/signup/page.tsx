import type { Metadata } from "next";
import { Suspense } from "react";
import SignupContent from "./signup-content";

export const metadata: Metadata = {
  title: "회원가입 | 리셋 재범방지교육센터",
  description: "실명, 생년월일을 등록하는 교육 수료 회원가입 페이지",
};

export default function SignupPage() {
  return <Suspense fallback={null}><SignupContent /></Suspense>;
}
