import type { Metadata } from "next";
import { Suspense } from "react";
import styles from "@/app/components/flow/flow.module.css";
import LoginContent from "./login-content";

export const metadata: Metadata = {
  title: "로그인 | 리셋 재범방지교육센터",
  description: "이메일 계정으로 강의실과 수료증 발급 흐름을 이용하는 회원 로그인 페이지",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<main className={styles.flow}><div className={styles.narrow}><h1>로그인</h1><p role="status" className={styles.lead}>로그인 화면을 준비하고 있습니다. 고른 교육은 그대로 있습니다.</p></div></main>}>
      <LoginContent />
    </Suspense>
  );
}
