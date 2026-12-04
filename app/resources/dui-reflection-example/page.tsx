import type { Metadata } from "next";
import { Suspense } from "react";
import ResourceDocumentPage from "../_components/resource-document-page";

export const metadata: Metadata = {
  title: "반성문 자기점검 및 작성 참고자료 | 리셋 재범방지교육센터",
  description: "심화이수과정 및 심리상담 종합과정 회원에게 제공되는 반성문 자기점검 및 작성 참고자료입니다.",
};

export default function DuiReflectionExamplePage() {
  return <Suspense fallback={<main className="min-h-screen bg-slate-100 px-4 py-16 text-center text-lg font-bold text-slate-700">자료를 준비하는 중입니다...</main>}><ResourceDocumentPage kind="example" /></Suspense>;
}
