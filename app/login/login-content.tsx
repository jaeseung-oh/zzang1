"use client";

import { useSearchParams } from "next/navigation";
import AuthPage from "../components/auth-page";
import { naverLoginErrorMessages } from "@/lib/auth/naver-login";

export default function LoginContent() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const authError = searchParams.get("provider") === "naver" ? naverLoginErrorMessages[searchParams.get("auth_error") || ""] : null;
  const notice = authError || searchParams.get("notice");

  return <AuthPage mode="login" nextPath={nextPath} notice={notice} />;
}
