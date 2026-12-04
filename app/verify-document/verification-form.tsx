"use client";

import { useState, type FormEvent } from "react";
import { siteInfo } from "@/lib/site-info";
import { prisonApiBase } from "@/lib/prison/api";

type LookupResult = "idle" | "checking" | "verified" | "not-found" | "error";

const certificateVerificationUrl = "https://issued-document-lookup-reset-edu-kakao-auth.cfv47.workers.dev/api/documents/verify";
const messages = {
  verified: "리셋재범방지교육센터의 유효한 발급 기록을 확인했습니다.",
  "not-found": "유효한 발급 기록을 찾을 수 없습니다. 발급번호를 다시 확인해 주세요.",
  error: "지금은 발급 기록을 조회할 수 없습니다. 잠시 후 다시 시도해 주세요.",
} as const;

export default function DocumentVerificationForm() {
  const [number, setNumber] = useState("");
  const [result, setResult] = useState<LookupResult>("idle");

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (result === "checking") return;
    setResult("checking");
    try {
      const numberToVerify = number.trim();
      const prisonDocument = numberToVerify.toUpperCase().startsWith("RESET-PRISON-");
      const verificationUrl = prisonDocument ? `${prisonApiBase}/api/documents/verify` : certificateVerificationUrl;
      const response = await fetch(verificationUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ number: numberToVerify }),
      });
      if (response.status === 400) {
        setResult("not-found");
        return;
      }
      if (!response.ok) throw new Error("Verification failed");
      const data: { verified?: boolean } = await response.json();
      if (typeof data.verified !== "boolean") throw new Error("Unexpected response");
      setResult(data.verified ? "verified" : "not-found");
    } catch {
      setResult("error");
    }
  }

  return (
    <div className="mt-7 rounded-2xl border border-slate-200 bg-[#F6F8FB] p-5 sm:p-7">
      <form onSubmit={verify} className="grid gap-3">
        <label htmlFor="document-number" className="font-bold text-slate-900">발급번호</label>
        <input id="document-number" value={number} onChange={(event) => { setNumber(event.target.value); setResult("idle"); }} placeholder="문서에 표시된 발급번호" autoComplete="off" spellCheck={false} required maxLength={60} disabled={result === "checking"} className="min-h-12 rounded-lg border border-slate-400 bg-white px-3 text-base text-slate-950" />
        <button type="submit" disabled={!number.trim() || result === "checking"} className="min-h-12 rounded-lg bg-[#173968] px-4 font-bold text-white disabled:opacity-60">{result === "checking" ? "조회 중…" : "발급번호 조회"}</button>
      </form>
      <div role="status" aria-live="polite">
        {result !== "idle" && result !== "checking" ? <p className="mt-4 break-keep font-semibold leading-7 text-slate-800">{messages[result]}</p> : null}
      </div>
      <p className="mt-4 break-keep text-sm leading-6 text-slate-600">번호로 확인하기 어려운 발급문서나 문서 내용 대조는 <a className="font-semibold underline" href={siteInfo.supportPhoneHref}>고객센터 {siteInfo.supportPhone}</a>로 문의해 주세요.</p>
    </div>
  );
}
