import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import DocumentVerificationForm from "./verification-form";

export const metadata: Metadata = pageMetadata({
  title: "발급문서 진위확인 | 리셋재범방지교육센터",
  description: "수료증·교육이수 상세내역서 등 리셋 재범방지교육센터 발급문서의 발급번호로 실제 발급 기록과 일치하는지 확인합니다.",
  path: "/verify-document/",
});

export default function VerifyDocumentPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:py-20">
      <h1 className="break-keep text-3xl font-black text-[#173968] sm:text-4xl">발급문서 진위확인</h1>
      <p className="mt-4 break-keep text-sm leading-7 text-slate-700 sm:text-base">문서에 표시된 발급번호로 리셋재범방지교육센터의 발급 기록을 확인할 수 있습니다.</p>
      <DocumentVerificationForm />
    </main>
  );
}
