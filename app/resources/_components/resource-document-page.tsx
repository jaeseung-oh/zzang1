"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { buttonClass } from "@/app/components/ui/button-styles";
import { centerLogoPath } from "@/app/components/SealStamp";
import { AnnotatedWritingText } from "@/app/components/handwriting-example";
import { newCourseDocumentBodies } from "@/lib/course/new-course-document-fulltext";
import { getVerifiedActiveUserEnrollments } from "@/lib/course/enrollment-service";
import {
  getPreventionDocumentCategoryFromCourseId,
  getPreventionDocumentCategoryFromEnrollment,
  isAdvancedPreventionDocumentsEnrollment,
  preventionDocumentCategoryLabels,
  type PreventionDocumentCategory,
} from "@/lib/course/prevention-documents";
import { reflectionGuideFullText } from "@/lib/course/reflection-guide-content";
import { requireAuthenticatedUser } from "@/lib/firebase/session";

export type ReflectionResourceKind = "guide" | "example";

type AccessState = "loading" | "allowed" | "denied" | "error";

type SelectedResource = {
  category: PreventionDocumentCategory;
  text: string;
};

const DOCUMENT_DISPLAY_TITLE = "반성문 자기점검 및 작성 참고자료";

const sectionStartByCategory: Partial<Record<PreventionDocumentCategory, string>> = {
  dui: "1. 음주운전 재범방지교육",
  fraud: "2. 사기 재범방지교육",
  violence: "3. 폭력범죄 재범방지교육",
  gambling: "4. 도박중독 재발방지교육",
  "sexual-offense": "5. 성범죄 재범방지교육",
  prostitution: "6. 성매매 재범방지교육",
  drug: "7. 마약중독 재범방지교육",
  "digital-crime": "8. 디지털범죄 재범방지교육",
  "reckless-retaliatory-driving": "9. 난폭·보복운전 재범방지교육",
  "defamation-insult": "10. 악플·모욕·명예훼손 재범방지교육",
  "unlicensed-driving": "11. 무면허운전 재범방지교육",
  "hangover-driving": "12. 숙취운전 재발방지교육",
  "voice-phishing": "13. 보이스피싱 재범방지교육",
  "digital-sexual-crime": "14. 디지털성범죄 재범방지교육",
  "legal-compliance-awareness": "15. 준법의식 교육",
};

const orderedSectionStarts = Object.values(sectionStartByCategory);

function getNoticeText() {
  return reflectionGuideFullText.split("\n\n1. 음주운전 재범방지교육")[0] || reflectionGuideFullText;
}

function getSectionText(category: PreventionDocumentCategory) {
  const courseGuide = newCourseDocumentBodies[category]?.["reflection-guide"];
  if (courseGuide) return courseGuide;
  const start = sectionStartByCategory[category];
  if (!start) return reflectionGuideFullText;
  const startIndex = reflectionGuideFullText.indexOf(start);
  if (startIndex < 0) return reflectionGuideFullText;
  const nextStartIndexes = orderedSectionStarts
    .map((heading) => reflectionGuideFullText.indexOf(heading, startIndex + start.length))
    .filter((index) => index > startIndex);
  const endIndex = nextStartIndexes.length ? Math.min(...nextStartIndexes) : reflectionGuideFullText.length;
  return reflectionGuideFullText.slice(startIndex, endIndex).trim();
}

function PrintActions() {
  const handlePrint = () => window.print();
  const handlePdf = () => {
    window.alert("인쇄 설정 화면에서 프린터를 ‘PDF로 저장’으로 선택하면 파일로 저장할 수 있습니다.");
    window.print();
  };

  return (
    <div className="resource-screen-only flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
      <button type="button" onClick={handlePrint} className={buttonClass("primary", "md", "w-full rounded-full px-6 font-black sm:w-auto")}>인쇄하기</button>
      <button type="button" onClick={handlePdf} className={buttonClass("warning", "md", "w-full rounded-full px-6 font-black sm:w-auto")}>PDF로 저장하기</button>
    </div>
  );
}

function AccessMessage({ state, onRetry }: { state: AccessState; onRetry: () => void }) {
  if (state === "loading") {
    return <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-lg font-bold text-slate-700 shadow-sm">로그인과 수강권 상태를 확인하는 중입니다...</div>;
  }
  if (state === "denied") {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
        <h1 className="break-keep text-2xl font-black text-slate-950">심화이수과정 또는 심리상담 종합과정 회원에게 제공되는 자료입니다.</h1>
        <p className="mt-3 break-keep text-base font-bold leading-8 text-slate-700">기본 수료과정 수강권만 있는 경우 이 자료는 열람할 수 없습니다.</p>
        <Link href="/courses" className={buttonClass("primary", "md", "mt-6 rounded-full px-6 font-black")}>과정 확인하기</Link>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-2xl font-black text-slate-950">권한 확인 중 오류가 발생했습니다.</h1>
      <p className="mt-3 text-base font-bold leading-8 text-slate-700">빈 화면 대신 다시 확인할 수 있습니다. 잠시 후 재시도해 주세요.</p>
      <button type="button" onClick={onRetry} className={buttonClass("primary", "md", "mt-6 rounded-full px-6 font-black")}>다시 시도</button>
    </div>
  );
}

function AgreementGate({ noticeText, checked, onCheckedChange, onOpen }: { noticeText: string; checked: boolean; onCheckedChange: (checked: boolean) => void; onOpen: () => void }) {
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 text-slate-950 sm:py-14">
      <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <p className="text-sm font-black uppercase tracking-[0.18em] text-indigo-700">리셋 재범방지교육센터 · 심화이수과정·심리상담 종합과정 제공 자료</p>
        <h1 className="mt-3 break-keep text-3xl font-black leading-tight sm:text-4xl">{DOCUMENT_DISPLAY_TITLE}</h1>
        <div className="mt-6 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 sm:p-6">
          <pre className="whitespace-pre-wrap break-keep font-sans text-xl font-black leading-10 text-amber-950 sm:text-2xl sm:leading-[3rem]">{noticeText}</pre>
        </div>
        <label className="mt-5 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-base font-black leading-7 text-slate-900">
          <input type="checkbox" checked={checked} onChange={(event) => onCheckedChange(event.target.checked)} className="mt-1 h-5 w-5 shrink-0" />
          <span>위 안내사항을 확인했으며, 본 자료를 일반적인 교육·작성 참고자료로 열람합니다.</span>
        </label>
        <button type="button" disabled={!checked} onClick={onOpen} className={buttonClass("primary", "lg", "mt-5 w-full rounded-full px-6 font-black disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600")}>자료 열람하기</button>
      </section>
    </main>
  );
}

export default function ResourceDocumentPage({ kind: _kind }: { kind: ReflectionResourceKind }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedCourseId = searchParams.get("courseId");
  const [state, setState] = useState<AccessState>("loading");
  const [attempt, setAttempt] = useState(0);
  const [noticeChecked, setNoticeChecked] = useState(false);
  const [noticeAccepted, setNoticeAccepted] = useState(false);
  const [selectedResource, setSelectedResource] = useState<SelectedResource | null>(null);
  const pathname = requestedCourseId ? "/resources/reflection-guide?courseId=" + encodeURIComponent(requestedCourseId) : "/resources/reflection-guide";
  const noticeText = useMemo(getNoticeText, []);

  useEffect(() => {
    let cancelled = false;

    const verifyAccess = async () => {
      setState("loading");
      try {
        const user = await requireAuthenticatedUser();
        const enrollments = await getVerifiedActiveUserEnrollments(user);
        const advancedEnrollments = enrollments.filter((enrollment) => isAdvancedPreventionDocumentsEnrollment(enrollment));
        if (!advancedEnrollments.length) {
          if (!cancelled) setState("denied");
          return;
        }
        const requestedCategory = requestedCourseId ? getPreventionDocumentCategoryFromCourseId(requestedCourseId) : null;
        const matchingEnrollment = requestedCategory
          ? advancedEnrollments.find((enrollment) => getPreventionDocumentCategoryFromEnrollment(enrollment) === requestedCategory)
          : advancedEnrollments[0];
        if (!matchingEnrollment) {
          if (!cancelled) setState("denied");
          return;
        }
        const category = requestedCategory || getPreventionDocumentCategoryFromEnrollment(matchingEnrollment);
        if (!cancelled) {
          setSelectedResource({ category, text: getSectionText(category) });
          setState("allowed");
        }
      } catch (error) {
        if (cancelled) return;
        if (error instanceof Error && error.message === "AUTH_LOGIN_REQUIRED") {
          const notice = encodeURIComponent("로그인 후 이용할 수 있습니다.");
          router.replace("/login?next=" + encodeURIComponent(pathname) + "&notice=" + notice);
          return;
        }
        console.error("[advanced-resource-access]", error);
        setState("error");
      }
    };

    void verifyAccess();
    return () => {
      cancelled = true;
    };
  }, [attempt, pathname, requestedCourseId, router]);

  if (state !== "allowed" || !selectedResource) {
    return <main className="min-h-screen bg-slate-100 px-4 py-16 text-slate-950"><AccessMessage state={state} onRetry={() => setAttempt((value) => value + 1)} /></main>;
  }

  if (!noticeAccepted) {
    return <AgreementGate noticeText={noticeText} checked={noticeChecked} onCheckedChange={setNoticeChecked} onOpen={() => setNoticeAccepted(true)} />;
  }

  const categoryTitle = preventionDocumentCategoryLabels[selectedResource.category];

  return (
    <main className="resource-print-root min-h-screen bg-slate-100 px-3 py-5 text-slate-950 sm:px-6 sm:py-8">
      <div className="resource-screen-only mx-auto mb-4 flex max-w-5xl flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <Link href="/dashboard#paid-member-resources" className="text-base font-black text-indigo-700 underline underline-offset-4">목록으로 돌아가기</Link>
          <p className="mt-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-500">심화이수과정·심리상담 종합과정 제공 자료</p>
        </div>
        <PrintActions />
      </div>

      <article className="resource-document relative mx-auto max-w-5xl overflow-hidden bg-white px-5 py-7 shadow-[0_24px_70px_rgba(15,23,42,0.12)] sm:px-10 sm:py-10 lg:px-14">
        <img src={centerLogoPath} alt="" aria-hidden="true" className="resource-watermark pointer-events-none absolute left-1/2 top-[42%] z-0 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 select-none object-contain opacity-[0.05]" />
        <div className="relative z-10">
          <header className="resource-section border-b-2 border-slate-900 pb-6">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-indigo-700">리셋 재범방지교육센터 · 심화이수과정·심리상담 종합과정 제공 자료</p>
            <h1 className="mt-3 break-keep text-3xl font-black leading-tight text-slate-950 sm:text-4xl">{DOCUMENT_DISPLAY_TITLE}</h1>
            <p className="mt-4 break-keep text-xl font-black leading-8 text-slate-800">{categoryTitle}</p>
          </header>

          <div className="mt-8 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 sm:p-6">
            <pre className="whitespace-pre-wrap break-keep font-sans text-xl font-black leading-10 text-amber-950 sm:text-2xl sm:leading-[3rem]">{noticeText}</pre>
          </div>

          <div className="mt-8 text-slate-900"><AnnotatedWritingText category={selectedResource.category} kind="reflection-guide" text={selectedResource.text} /></div>

          <footer className="resource-print-source mt-10 border-t border-slate-300 pt-5 text-sm font-bold leading-6 text-slate-500">
            <p>리셋 재범방지교육센터 교육자료 · {DOCUMENT_DISPLAY_TITLE} · {categoryTitle}</p>
            <p className="resource-page-number">인쇄 페이지 </p>
          </footer>
        </div>
      </article>

      <div className="resource-screen-only mx-auto mt-4 flex max-w-5xl flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <p className="text-sm font-bold leading-7 text-slate-600">PDF 저장은 인쇄 설정 화면에서 프린터를 ‘PDF로 저장’으로 선택하세요.</p>
        <PrintActions />
      </div>
    </main>
  );
}
