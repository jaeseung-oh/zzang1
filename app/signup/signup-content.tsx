"use client";

import { useSearchParams } from "next/navigation";
import AuthPage from "../components/auth-page";

export default function SignupContent() {
  const searchParams = useSearchParams();
  return <AuthPage mode="signup" nextPath={searchParams.get("next")} notice={searchParams.get("notice")} />;
}
