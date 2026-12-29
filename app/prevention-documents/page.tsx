"use client";

import Link from "next/link";
import type { User } from "firebase/auth";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getVerifiedUserEnrollments, isEnrollmentActive } from "@/lib/course/enrollment-service";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { getUserProfile } from "@/lib/firebase/user-profile";
import { isSuperAdmin } from "@/lib/auth/auth-role-service";
import styles from "@/app/components/flow/flow.module.css";
import FormDocument from "./form-document";
import { isFormKind } from "@/lib/documents/prevention-paper";
import BirthDateEditor from "@/app/components/flow/birth-date-editor";
import DocumentOutput from "@/app/components/flow/document-output";
import { trackEvent } from "@/lib/analytics/ga";
import {
  buildDocumentIdentity,
  getPreventionDocument,
  getPreventionDocumentCategoryFromEnrollment,
  getPreventionDocumentsApplyHref,
  getPreventionDocumentsForCategory,
  canAccessPreventionDocument,
  isPreventionDocumentsEnrollment,
  preventionDocumentCategoryLabels,
  type PreventionDocumentCategory,
  type PreventionDocumentIdentity,
  type PreventionDocumentKind,
} from "@/lib/course/prevention-documents";
import { centerLogoPath } from "@/app/components/SealStamp";
import { AnnotatedWritingText, HandwritingComment, HandwritingExample } from "@/app/components/handwriting-example";
import { createPdfFromJpeg, downloadPdfFromJpeg, formatCompactDate, inlineImages, normalizeCanvasColors, sanitizeFilePart } from "@/lib/pdf-client";
import { fullPreventionPlanBodies } from "@/lib/course/prevention-plan-fulltext";
import { prostitutionEducationReviewExamples, prostitutionEducationReviewQuestions } from "@/lib/course/prostitution-document-fulltext";
import { courseWritingMaterials } from "@/lib/course/course-writing-materials";
import { exampleNotice, getDocumentContent, type BasicPreventionDocumentKind, type DocumentSection } from "@/lib/course/prevention-document-packs";
import { newCourseDocumentBodies } from "@/lib/course/new-course-document-fulltext";

const blank = "____________";
const paperStyles = `
  .document-paper { color:#222; font-family:"Noto Sans KR",Pretendard,"Malgun Gothic",sans-serif; font-size:10.5pt; line-height:1.65; }
  .document-letterhead { border-bottom:1.5px solid #1e3550; padding-bottom:7mm; }
  .document-center-name { color:#1e3550; font-size:9.5pt; font-weight:700; letter-spacing:.04em; }
  .document-title { margin:4mm 0 0; color:#1e3550; font-size:21pt; font-weight:800; line-height:1.3; letter-spacing:.04em; text-align:center; }
  .document-identity { width:100%; margin-top:7mm; border-collapse:collapse; table-layout:fixed; font-size:10pt; }
  .document-identity th,.document-identity td { border:1px solid #d9e1e8; padding:2.6mm 3mm; vertical-align:middle; }
  .document-identity th { width:22mm; background:#f4f6f8; color:#1e3550; font-weight:700; text-align:left; }
  .document-section { margin-top:7mm; break-inside:auto; page-break-inside:auto; }
  .document-section-title { margin:0 0 3mm; border-left:2.5px solid #1e3550; padding-left:3mm; color:#1e3550; font-size:12.5pt; font-weight:800; line-height:1.45; break-after:avoid; page-break-after:avoid; }
  .document-section-content { color:#222; font-size:10.5pt; line-height:1.65; }
  .document-section-content p + p { margin-top:3mm; }
  .document-section-content li { margin-top:1.5mm; }
  .document-table { width:100%; border-collapse:collapse; table-layout:fixed; font-size:10pt; }
  .document-table thead { display:table-header-group; }
  .document-table tr { break-inside:avoid; page-break-inside:avoid; }
  .document-table th,.document-table td { border:1px solid #d9e1e8; padding:3mm; vertical-align:top; overflow-wrap:anywhere; }
  .document-table th { background:#f4f6f8; color:#1e3550; font-weight:700; }
  .document-signature { break-inside:avoid; page-break-inside:avoid; }
  .document-notice { border:1px solid #d9e1e8; background:#f4f6f8; color:#666; }
  .document-watermark { opacity:.035; }
  .document-footer { display:none; color:#666; font-size:8.5pt; }
`;
const printStyles = `
  @page { size: A4 portrait; margin: 20mm 20mm 18mm; }
  @media print {
    html,body { width:210mm !important; margin:0 !important; padding:0 !important; background:#fff !important; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    body * { visibility:hidden !important; }
    .document-print-area,.document-print-area * { visibility:visible !important; }
    .document-print-area { position:absolute !important; inset:0 auto auto 0 !important; width:100% !important; max-width:none !important; margin:0 !important; padding:0 !important; background:#fff !important; }
    .document-paper { width:100% !important; max-width:none !important; margin:0 !important; padding:0 !important; overflow:visible !important; box-shadow:none !important; border:0 !important; outline:0 !important; --tw-ring-shadow:0 0 #0000 !important; }
    .document-watermark { display:none !important; }
    .no-print { display:none !important; }
    .document-notice { background:#f4f6f8 !important; }
    .document-footer { position:fixed; right:0; bottom:-11mm; left:0; display:flex; justify-content:space-between; border-top:1px solid #d9e1e8; padding-top:2.5mm; }
    .document-page-number::after { content:counter(page) " / " counter(pages); }
    h1,h2,h3 { break-after:avoid; page-break-after:avoid; }
    p,li { orphans:3; widows:3; }
  }
`;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="document-section"><h2 className="document-section-title">{title}</h2><div className="document-section-content">{children}</div></section>;
}

function Signature({ label = "작성자", extra }: { label?: string; extra?: boolean }) {
  return <div className="document-signature"><div className="mt-8 grid grid-cols-2 gap-4 text-[15px]"><p>{label}: {blank}</p><p>서명: {blank}</p></div>{extra ? <div className="mt-6 grid grid-cols-3 gap-4 text-[15px]"><p>확인자: {blank}</p><p>서명: {blank}</p><p>관계: {blank}</p></div> : null}</div>;
}

function DocumentHeader({ title }: { title: string }) {
  return <header className="document-letterhead"><p className="document-center-name">리셋재범방지교육센터</p><h1 className="document-title">{title}</h1></header>;
}

function IdentityTable({ identity }: { identity: PreventionDocumentIdentity }) {
  return <table className="document-identity !mt-0"><tbody><tr><th>성명:</th><td>{identity.name?.trim() || blank}</td><th>생년월일:</th><td>{identity.birthDate?.trim() || blank}</td></tr><tr><th>연락처:</th><td>{identity.phoneNumber?.trim() || blank}</td><th>작성일:</th><td>{identity.writtenDate?.trim() || blank}</td></tr><tr><th>주소:</th><td colSpan={3}>{identity.address?.trim() || blank}</td></tr></tbody></table>;
}

function DocumentFooter() {
  return <footer className="document-footer" aria-hidden="true"><span>리셋재범방지교육센터</span><span className="document-page-number" /></footer>;
}



const educationReviewQuestions: Partial<Record<PreventionDocumentCategory, string[]>> = {
  dui: ["교육 전에는 음주 후 운전 가능 여부를 어떤 기준으로 판단했습니까?", "본인에게 가장 위험한 음주·운전 상황은 무엇입니까?", "교육을 통해 새롭게 알게 된 음주운전 위험은 무엇입니까?", "앞으로 술자리 전에 미리 차단할 행동은 무엇입니까?", "다음 술자리부터 바꿀 행동 3가지는 무엇입니까?"],
  violence: ["갈등 상황에서 본인에게 먼저 나타나는 분노 신호는 무엇입니까?", "화를 낸 이유와 실제 폭력 행동의 책임을 어떻게 구분할 수 있습니까?", "상대방 탓으로 돌렸던 생각이나 표현은 무엇입니까?", "폭력으로 이어질 수 있는 위험한 생각은 무엇입니까?", "다음 갈등 상황에서 대화를 멈출 기준은 무엇입니까?", "피해자의 입장에서 다시 생각하게 된 점은 무엇입니까?"],
  gambling: ["도박을 다시 하게 만드는 생각이나 상황은 무엇입니까?", "손실을 만회하려는 마음이 판단에 어떤 영향을 주었습니까?", "본인에게 가장 위험한 시간, 장소, 금전 상황은 무엇입니까?", "도박 접근 경로 중 먼저 차단할 것은 무엇입니까?", "돈과 휴대폰 사용을 어떻게 관리하겠습니까?", "충동이 생겼을 때 도움을 요청할 사람은 누구입니까?"],
  prostitution: prostitutionEducationReviewQuestions,
  "sexual-offense": ["상대방의 의사를 추측하지 않기 위해 무엇을 확인해야 합니까?", "동의와 경계에 대해 교육에서 새롭게 알게 된 점은 무엇입니까?", "본인이 조심해야 할 자기합리화는 무엇입니까?", "상대방이 불편함을 보이면 어떻게 행동하겠습니까?", "술이나 감정이 판단에 미치는 영향을 어떻게 관리하겠습니까?", "피해자의 입장에서 다시 생각하게 된 점은 무엇입니까?"],
  drug: ["약물 재사용 위험을 높이는 사람·장소·감정은 무엇입니까?", "한 번쯤은 괜찮다는 생각이 왜 위험합니까?", "약물과 연결된 접근 경로 중 먼저 정리할 것은 무엇입니까?", "스트레스나 외로움이 생겼을 때 약물 대신 선택할 행동은 무엇입니까?", "갈망이나 충동이 생겼을 때 어떤 행동을 하겠습니까?", "도움을 요청할 대상과 방법은 무엇입니까?"],
  "digital-crime": ["온라인 행동이 현실의 피해로 이어진다는 점에서 새롭게 알게 된 내용은 무엇입니까?", "동의 없는 촬영·저장·전송·공유가 왜 위험합니까?", "본인에게 위험한 디지털 사용 시간과 환경은 무엇입니까?", "충동이 생겼을 때 기기 사용을 어떻게 중단하겠습니까?", "타인의 통제권을 존중하기 위해 지킬 기준은 무엇입니까?", "재유포와 2차 피해를 막기 위해 어떤 원칙을 세우겠습니까?"],
  fraud: ["금전 거래에서 사실을 숨기고 싶었던 상황은 무엇입니까?", "나중에 해결하면 된다는 생각이 왜 위험합니까?", "상대방의 판단에 중요한 사실은 어떻게 확인하겠습니까?", "급한 상황에서 결정을 멈출 기준은 무엇입니까?", "제3자 검토를 받을 대상은 누구입니까?", "피해회복을 위해 현실적으로 실행할 계획은 무엇입니까?"],
  "voice-phishing": ["보이스피싱 범죄 제안으로 이어질 수 있는 위험상황은 무엇입니까?", "고수익 제안이나 구직 제안을 확인할 기준은 무엇입니까?", "계좌 제공, 현금 전달, 물품 수거 요청을 왜 거절해야 합니까?", "의심 연락을 받았을 때 누구에게 먼저 확인하겠습니까?", "다시 접촉하지 않기 위해 정리할 연락처와 채널은 무엇입니까?", "고위험 상황에서 즉시 중단할 행동은 무엇입니까?"],
  "digital-sexual-crime": ["디지털성범죄의 피해 영향에 대해 새롭게 알게 된 내용은 무엇입니까?", "동의 없는 촬영·저장·전송·공유가 왜 위험합니까?", "본인에게 위험한 온라인 사용 환경은 무엇입니까?", "피해자 접촉과 2차 피해를 막기 위해 무엇을 지키겠습니까?", "위험 계정, 사이트, 채팅방을 어떻게 관리하겠습니까?", "온라인 행동 전 타인의 권리와 경계를 어떻게 확인하겠습니까?"],
  "unlicensed-driving": ["무면허 상태에서 운전해도 된다고 생각하게 만드는 예외는 무엇입니까?", "짧은 거리나 급한 일정이 왜 운전 이유가 될 수 없습니까?", "차량 열쇠와 차량 접근을 어떻게 차단하겠습니까?", "출퇴근이나 업무 이동의 대체수단은 무엇입니까?", "갑작스러운 차량 이동 상황에서는 누구에게 도움을 요청하겠습니까?", "면허 회복 전까지 지킬 원칙은 무엇입니까?"],
  "hangover-driving": ["잠을 자면 괜찮다고 판단했던 기준은 무엇입니까?", "숙취 상태와 실제 운전 가능 상태는 왜 다를 수 있습니까?", "다음 날 운전 일정이 있을 때 전날 무엇을 조정하겠습니까?", "조금이라도 불확실할 때 선택할 대체수단은 무엇입니까?", "전날 음주량과 귀가시간을 어떻게 관리하겠습니까?", "숙취운전을 막기 위한 생활 원칙은 무엇입니까?"],
  "reckless-retaliatory-driving": ["운전 중 분노가 올라오는 대표 상황은 무엇입니까?", "상대 차량의 행동을 공격으로 해석했던 경험은 무엇입니까?", "보복 행동이 다른 사람에게 줄 수 있는 피해는 무엇입니까?", "보복 행동 대신 선택할 안전 행동은 무엇입니까?", "감속·거리두기·정차 기준을 어떻게 정하겠습니까?", "운전 전 감정과 피로를 어떻게 점검하겠습니까?"],
  "legal-compliance-awareness": ["법규 위반으로 이어질 수 있는 나의 위험상황은 무엇입니까?", "이번 한 번은 괜찮다고 생각하게 만드는 예외는 무엇입니까?", "감정이나 압박이 있을 때 판단을 멈출 기준은 무엇입니까?", "중요한 결정 전 확인해야 할 절차는 무엇입니까?", "혼자 판단하지 않기 위해 도움을 요청할 사람은 누구입니까?", "생활 속에서 매주 점검할 준법 실천 항목은 무엇입니까?"],
  "defamation-insult": ["감정적으로 말이나 글을 남기게 되는 상황은 무엇입니까?", "게시 전 확인하지 않으면 어떤 피해가 생길 수 있습니까?", "본인이 조심해야 할 모욕적 표현이나 단정적 표현은 무엇입니까?", "글을 올리기 전 사실 여부와 공개 범위를 어떻게 확인하겠습니까?", "감정이 격할 때 30분 동안 대신 할 행동은 무엇입니까?", "피해자 접촉과 2차 피해를 막기 위해 무엇을 지키겠습니까?"],
};

const educationReviewExamples: Partial<Record<PreventionDocumentCategory, string[]>> = {
  dui: [
    "이번 음주운전 재범방지교육을 들으면서 가장 크게 느낀 점은 음주운전이 단순히 술을 마신 상태에서 운전대를 잡는 한 번의 실수로만 볼 수 있는 행동이 아니라는 것이었습니다. 이전에는 음주운전을 하지 않기 위해서는 술을 마신 날 운전만 하지 않으면 된다고 단순하게 생각했습니다. 하지만 교육을 통해 음주운전이 발생하기까지에는 음주 상황, 이동수단에 대한 준비 부족, 순간적인 판단, 자신의 상태에 대한 과신, 귀찮음이나 비용에 대한 생각 등 여러 요인이 연속적으로 작용할 수 있다는 것을 알게 되었습니다.",
    "특히 행동사슬에 대한 내용이 기억에 남았습니다. 음주운전은 운전대를 잡는 마지막 순간에 갑자기 발생하는 것이 아니라 그 이전부터 여러 선택이 이어진 결과일 수 있다는 설명을 들으면서 제 행동을 돌아보게 되었습니다. 술자리에 차를 가지고 가는 것, 술을 얼마나 마실지 미리 정하지 않는 것, ‘조금밖에 마시지 않았으니 괜찮다’고 생각하는 것, 대리운전이나 택시를 이용하는 것을 번거롭게 여기는 것과 같은 행동들이 결국 위험한 상황으로 이어질 수 있다는 점을 이해하게 되었습니다.",
    "알코올의 흡수와 대사에 관한 교육도 도움이 되었습니다. 사람의 느낌과 실제 혈중알코올농도가 반드시 일치하는 것은 아니며, 스스로 술이 깼다고 느끼는 것이 안전하게 운전할 수 있다는 객관적인 근거가 될 수 없다는 점을 배웠습니다. 체중이나 성별, 음주량, 음주 속도, 음식 섭취 여부 등 여러 조건에 따라 영향을 받을 수 있기 때문에 자신의 경험만 믿고 판단해서는 안 된다는 생각이 들었습니다.",
    "인지행동치료와 관련된 내용에서는 행동에 앞서 어떤 생각을 하는지가 중요하다는 것을 알게 되었습니다. ‘이 정도는 괜찮겠지’, ‘집이 가까우니까 문제없을 것이다’, ‘지금까지 사고가 없었으니 이번에도 괜찮다’, ‘대리운전비가 아깝다’와 같은 생각은 그 순간에는 그럴듯하게 느껴질 수 있지만 위험한 행동을 정당화하는 생각이 될 수 있습니다. 과거에 아무 문제가 없었다는 사실이 다음 행동의 안전을 보장하지 않는다는 점도 다시 생각하게 되었습니다.",
    "또한 음주운전으로 인한 피해가 운전자 개인에게만 끝나는 것이 아니라는 점도 중요하게 느껴졌습니다. 사고가 발생하면 아무런 잘못이 없는 다른 운전자나 보행자, 그 가족에게까지 돌이킬 수 없는 피해를 줄 수 있습니다. 형사처벌이나 경제적 손실도 크지만 피해자가 겪게 되는 신체적·정신적 고통까지 생각한다면 음주운전을 단순히 개인적인 실수로 생각해서는 안 된다고 느꼈습니다.",
    "이번 교육을 통해 앞으로는 ‘술을 마시고 나서 운전 여부를 판단하지 않는 것’이 중요하다고 생각하게 되었습니다. 이미 술을 마신 상태에서 스스로 괜찮은지 판단하는 것보다 술을 마시기 전에 차량을 두고 이동하거나 대중교통을 이용하는 것이 훨씬 확실한 방법이라고 생각합니다. 부득이하게 차량을 가지고 간 경우에도 대리운전을 이용하고, 다음 날까지 음주의 영향이 남아 있을 가능성이 있다면 운전을 하지 않겠습니다.",
    "또한 위험상황에 대비한 개인적인 원칙도 세울 필요가 있다고 느꼈습니다. 술자리가 예정되어 있는 날에는 처음부터 차량을 가져가지 않고, 귀가수단을 미리 정해두겠습니다. 예상하지 못한 술자리가 생긴 경우에도 ‘한 잔 정도니까 괜찮다’고 생각하지 않고 차량을 두고 귀가하겠습니다. 다음 날 운전 일정이 있다면 전날 음주량과 시간을 관리하고, 조금이라도 불확실하다면 다른 이동수단을 이용하겠습니다.",
    "이번 교육을 통해 가장 크게 바뀐 것은 음주운전을 예방하는 방법을 의지의 문제로만 생각하지 않게 된 것입니다. 다시는 하지 않겠다는 다짐도 중요하지만 위험한 상황 자체가 만들어지지 않도록 생활방식을 바꾸는 것이 더 중요하다고 생각합니다. 앞으로는 순간적인 판단에 의존하지 않고 미리 정한 원칙을 지키며 행동하겠습니다. 이번 교육에서 배운 내용을 일회성으로 끝내지 않고 실제 생활에서 지속적으로 실천하여 같은 문제가 반복되지 않도록 노력하겠습니다.",
  ],
  "hangover-driving": [
    "이번 교육을 받기 전에는 숙취운전에 대해 술을 마신 직후의 음주운전과는 조금 다르게 생각했던 부분이 있었습니다. 잠을 충분히 자고 아침에 일어나 정신이 맑다고 느껴지면 운전해도 괜찮을 것이라고 생각하기 쉬웠습니다. 그러나 이번 교육을 통해 숙취운전 역시 혈중알코올농도가 기준 이상이라면 법적으로 음주운전에 해당하며, 자신이 술이 깼다고 느끼는 것과 실제 체내 알코올이 모두 제거된 것은 전혀 다른 문제라는 점을 알게 되었습니다.",
    "특히 알코올이 체내에서 흡수되고 대사되는 과정에 대한 내용이 기억에 남았습니다. 잠을 자거나 물을 많이 마시고, 샤워를 하거나 커피를 마신다고 해서 체내 알코올이 갑자기 사라지는 것이 아니라는 사실을 배웠습니다. 결국 일정한 대사과정을 거쳐야 하기 때문에 전날 늦게까지 많은 술을 마셨다면 다음 날 아침에도 알코올이 남아 있을 가능성을 생각해야 한다는 것을 알게 되었습니다.",
    "무엇보다 위험한 것은 자신의 느낌을 기준으로 운전 가능 여부를 결정하는 것이라고 생각하게 되었습니다. 아침에 일어났을 때 두통이나 메스꺼움이 없고 정신이 또렷하다고 느끼면 ‘이 정도면 괜찮다’고 판단할 수 있습니다. 하지만 교육을 통해 주관적인 느낌과 실제 운전능력, 혈중알코올 상태가 반드시 일치하지 않는다는 점을 알게 되었습니다.",
    "교육을 들으며 숙취운전을 예방하기 위해서는 다음 날 아침에 판단하는 것보다 전날부터 계획하는 것이 중요하다는 생각이 들었습니다. 다음 날 출근이나 중요한 일정 때문에 운전을 해야 한다면 전날의 음주 자체를 조절해야 하고, 예상보다 술을 많이 마셨다면 다음 날 차량을 운전하지 않을 수 있는 대체수단을 미리 마련해야 합니다.",
    "앞으로는 전날 음주량이 많았거나 늦은 시간까지 술을 마셨다면 다음 날 아침 ‘괜찮은 것 같다’는 느낌만으로 운전하지 않겠습니다. 대중교통이나 택시를 이용하고, 가족이나 지인의 도움을 받을 수 있다면 미리 요청하겠습니다. 중요한 것은 불편함을 감수하더라도 위험 가능성을 제거하는 것이라고 생각합니다.",
    "이번 교육은 숙취를 빨리 없애는 방법을 배우는 교육이 아니라, 숙취 상태에서 발생할 수 있는 잘못된 판단을 예방하는 교육이라는 점에서도 의미가 있었습니다. 결국 재범을 예방하기 위해서는 정확하지 않은 개인적 경험이나 자신감을 믿는 것이 아니라 안전한 행동기준을 미리 만들어 두어야 한다고 생각합니다.",
    "앞으로 음주가 예정되어 있을 때에는 그날의 귀가방법뿐만 아니라 다음 날 이동방법까지 함께 생각하겠습니다. 특히 다음 날 운전 일정이 있는 경우에는 음주량과 종료시간을 더욱 신중하게 관리하고, 조금이라도 불확실하다면 운전하지 않는 것을 원칙으로 삼겠습니다.",
    "이번 교육을 통해 숙취운전 역시 충분히 예방할 수 있는 행동이라는 것을 배웠습니다. 순간적으로 ‘괜찮겠지’라고 판단하기보다 사전에 세운 원칙을 지키고, 나와 다른 사람의 안전을 가장 먼저 생각하는 습관을 만들어가겠습니다.",
  ],
  "unlicensed-driving": [
    "이번 무면허운전 재범방지교육을 통해 가장 먼저 다시 생각하게 된 것은 ‘운전을 할 수 있는 능력’과 ‘운전을 할 수 있는 자격’은 서로 다른 문제라는 점이었습니다. 운전 경험이 많거나 실제 차량을 조작할 수 있다고 해서 법적으로 운전할 수 있는 자격까지 갖추고 있는 것은 아니라는 사실을 분명하게 인식하게 되었습니다.",
    "무면허운전은 경우에 따라 ‘운전은 할 줄 아니까’, ‘가까운 거리니까’, ‘잠깐 이동하는 것이니까’라는 생각으로 위험성을 작게 평가하기 쉽다고 생각합니다. 하지만 교육을 들으며 이런 생각 자체가 위법행동을 반복하게 만드는 합리화가 될 수 있다는 점을 알게 되었습니다. 운전 거리가 짧다고 해서 사고 가능성이 없어지는 것도 아니고, 운전 경험이 있다고 해서 법적인 자격이 생기는 것도 아닙니다.",
    "특히 자신의 행동을 합리화하는 사고를 점검하는 과정이 기억에 남았습니다. ‘이번 한 번만’, ‘단속만 안 되면 된다’, ‘급한 일이니까 어쩔 수 없다’는 생각은 당장의 불편함을 해결하는 데만 집중하게 만들고 장기적인 결과를 생각하지 못하게 할 수 있습니다. 이러한 생각이 떠올랐을 때 그대로 행동으로 옮기지 않고 멈춰서 결과를 생각하는 과정이 필요하다는 것을 배웠습니다.",
    "교육에서 다룬 STOP 방식도 실제 생활에서 활용할 수 있을 것 같습니다. 운전해야 한다는 충동이나 상황이 생겼을 때 즉시 행동하지 않고 먼저 멈춘 뒤, 현재 상황을 객관적으로 살펴보고, 가능한 다른 방법을 찾고, 그 방법을 실행하는 것입니다. 급한 상황에서도 택시, 대중교통, 가족이나 지인의 도움 등 다른 선택지가 있는지 먼저 확인하는 습관을 들이겠습니다.",
    "차량에 대한 접근 자체를 관리하는 것도 중요하다고 느꼈습니다. 운전할 자격이 없는 기간에는 차량 열쇠를 직접 보관하지 않거나 신뢰할 수 있는 가족에게 맡기는 등 실제 행동을 어렵게 만드는 환경을 만드는 것도 재범 예방에 도움이 될 수 있다고 생각합니다.",
    "앞으로는 무면허 상태에서 어떠한 이유로도 운전하지 않겠다는 원칙을 분명히 세우겠습니다. 예상되는 이동 일정은 미리 대중교통이나 택시를 이용할 수 있도록 준비하고, 갑작스러운 상황에서도 무면허운전을 해결방법으로 선택하지 않겠습니다.",
    "또한 단순히 처벌을 피하기 위해 운전하지 않는다는 생각보다는 법에서 운전자격을 요구하는 이유를 이해하고 지키는 태도가 필요하다고 생각합니다. 도로는 혼자 사용하는 공간이 아니며 한 사람의 잘못된 판단이 다른 사람의 생명과 안전에도 영향을 미칠 수 있기 때문입니다.",
    "이번 교육을 계기로 제 행동을 결과뿐만 아니라 그 행동에 이르게 하는 생각과 상황까지 돌아보게 되었습니다. 앞으로는 ‘다시는 하지 않겠다’는 말에 그치지 않고 차량 접근을 관리하고 대체 이동수단을 준비하는 등 실제 행동으로 이어지는 계획을 실천하겠습니다.",
  ],
  "reckless-retaliatory-driving": [
    "이번 난폭운전 재범방지교육을 통해 운전 중의 감정과 행동이 얼마나 빠르게 연결될 수 있는지를 생각해보게 되었습니다. 평소에는 침착한 사람이라도 도로에서는 끼어들기, 급정거, 경적, 정체 등의 상황에서 순간적으로 화가 날 수 있고, 그 감정을 제대로 조절하지 못하면 과속이나 급차로 변경 등 위험한 행동으로 이어질 수 있다는 것을 알게 되었습니다.",
    "예전에는 운전 중 상대방이 먼저 잘못했다면 화가 나는 것이 당연하다고 생각할 수도 있었습니다. 하지만 상대방의 잘못과 내가 위험한 운전을 하는 것은 별개의 문제라는 점을 교육을 통해 다시 생각하게 되었습니다. 다른 운전자가 잘못했다고 해서 나에게 위험한 방식으로 대응할 권리가 생기는 것은 아닙니다.",
    "특히 운전 중에는 판단하고 행동하기까지의 시간이 매우 짧기 때문에 감정이 올라온 뒤에 조절하려 하기보다 미리 행동원칙을 정해놓는 것이 중요하다고 느꼈습니다. 상대방 차량과 거리를 두고, 속도를 줄이고, 필요하다면 경로를 변경하여 상황 자체에서 벗어나는 것이 더 안전한 방법이라고 생각합니다.",
    "또한 목적지에 몇 분 빨리 도착하는 것보다 안전하게 도착하는 것이 훨씬 중요하다는 당연한 사실도 다시 생각하게 되었습니다. 급한 마음으로 과속하거나 반복적으로 차선을 변경해도 실제로 줄일 수 있는 시간은 크지 않을 수 있지만 그 과정에서 발생하는 사고 위험은 훨씬 커질 수 있습니다.",
    "앞으로 운전 중 화가 나는 상황이 발생하면 상대방을 바로잡으려 하지 않고 제 차량을 안전하게 운전하는 것에 집중하겠습니다. 경적이나 상향등도 감정을 표현하기 위한 수단으로 사용하지 않고 실제 안전을 위해 필요한 경우에만 사용하겠습니다.",
    "출발시간을 조금 더 여유 있게 잡는 것도 실천하려고 합니다. 시간에 쫓기면 평소보다 작은 상황에도 예민해지고 위험한 판단을 할 가능성이 높아질 수 있기 때문입니다. 피곤하거나 스트레스가 심한 상태에서도 제 감정 상태를 먼저 점검하겠습니다.",
    "이번 교육을 통해 안전운전은 운전기술만의 문제가 아니라 감정과 생각을 조절하는 능력과도 관련되어 있다는 것을 배웠습니다. 앞으로 도로 위에서 상대방의 행동을 통제하려 하기보다 제가 통제할 수 있는 속도, 거리, 차선, 감정에 집중하겠습니다.",
    "이번 교육에서 가장 중요하게 느낀 것은 도로에서 발생한 갈등을 개인적인 공격으로 받아들이지 않는 것이었습니다. 상대 차량의 끼어들기나 경적 등의 행동을 ‘나를 무시했다’, ‘일부러 나에게 그랬다’고 해석하기 시작하면 분노가 커지고 상대방에게 되갚아주고 싶은 생각으로 이어질 수 있다는 점을 이해하게 되었습니다.",
    "하지만 실제로 상대방이 어떤 의도로 행동했는지는 알 수 없는 경우가 많습니다. 단순한 실수일 수도 있고 제가 보지 못한 상황이 있었을 수도 있습니다. 상대방의 의도를 확인할 수 없는 상태에서 부정적인 의도를 단정하고 대응하는 것은 결국 위험을 더 크게 만들 수 있다고 생각합니다.",
    "보복운전은 감정을 행동으로 표현하는 순간 자신뿐 아니라 도로 위의 전혀 관계없는 사람들까지 위험하게 만들 수 있습니다. 차량은 큰 피해를 일으킬 수 있는 수단이기 때문에 화가 난 상태에서 상대 차량을 따라가거나 진로를 방해하는 행동은 매우 위험하다는 것을 다시 인식했습니다.",
    "앞으로 비슷한 상황이 생기면 상대 차량과 거리를 두는 것을 가장 먼저 실천하겠습니다. 화가 난 상태에서는 상대방을 쫓아가거나 옆에 붙지 않고 속도를 낮추고 안전한 거리를 확보하겠습니다. 감정이 가라앉지 않는다면 안전한 장소에 정차하여 마음을 진정시킨 뒤 다시 운전하겠습니다.",
    "또한 상대방의 잘못을 직접 해결하려 하지 않겠습니다. 필요한 상황이라면 적법한 방법을 이용하고, 도로에서 개인적으로 상대방을 응징하려는 행동은 하지 않겠습니다.",
    "이번 교육을 통해 분노 자체가 문제가 아니라 분노가 생겼을 때 어떤 행동을 선택하는지가 중요하다는 것을 배웠습니다. 앞으로 운전 중 갈등 상황에서는 ‘이 행동을 계속하면 어떤 결과가 생길 것인가’를 먼저 생각하고 상황에서 벗어나는 것을 우선하겠습니다.",
  ],
  violence: [
    "이번 폭력범죄 재범방지교육을 들으며 폭력은 단순히 순간적으로 화가 나서 발생하는 행동이라고만 생각해서는 안 된다는 것을 알게 되었습니다. 갈등 상황에서 어떤 생각을 하고 감정을 어떻게 받아들이며 행동을 선택하는지에 따라 결과가 달라질 수 있다는 점을 생각하게 되었습니다.",
    "특히 상대방의 말이나 행동을 모욕이나 도발로 단정하면 분노가 빠르게 커질 수 있다는 점이 기억에 남았습니다. 화가 나는 감정 자체를 없앨 수는 없지만 감정이 생겼다고 해서 반드시 폭력적으로 행동해야 하는 것은 아니라는 사실을 다시 생각했습니다.",
    "폭력은 그 순간 갈등을 해결하는 것처럼 느껴질 수 있지만 실제로는 피해자에게 신체적·정신적 피해를 주고 자신에게도 형사적·경제적·사회적 결과를 남길 수 있습니다. 가족과 주변 사람들에게까지 영향을 미칠 수 있다는 점도 생각하게 되었습니다.",
    "앞으로는 감정이 크게 올라오는 상황에서 대화를 계속 이어가려고 하지 않고 일단 물리적으로 거리를 두겠습니다. 목소리가 커지고 몸에 힘이 들어가거나 상대방에게 공격적인 말을 하고 싶어지는 등의 신호를 제 개인적인 위험신호로 생각하겠습니다.",
    "또한 술이나 스트레스처럼 자기통제력을 떨어뜨릴 수 있는 상황도 관리하겠습니다. 반복적으로 갈등이 발생하는 사람이나 장소가 있다면 미리 대응방법을 생각하고 필요하다면 주변 사람이나 전문가에게 도움을 요청하겠습니다.",
    "이번 교육을 통해 재범방지는 단순히 화를 참는 것이 아니라 위험신호를 빨리 알아차리고 행동이 발생하기 전에 상황을 중단하는 과정이라는 것을 배웠습니다. 앞으로 갈등 상황에서 폭력이 아닌 다른 방법으로 문제를 해결하는 습관을 만들어가겠습니다.",
  ],
  prostitution: prostitutionEducationReviewExamples,
  "sexual-offense": [
    "이번 성범죄 재범방지교육을 통해 가장 중요하게 생각하게 된 것은 상대방의 동의와 경계를 제 입장이 아니라 상대방의 입장에서 명확하게 확인해야 한다는 점이었습니다. 친밀한 관계이거나 과거에 동의한 적이 있다는 이유만으로 현재의 동의까지 당연하게 생각해서는 안 된다는 점을 다시 생각하게 되었습니다.",
    "또한 자신의 행동을 ‘이 정도는 괜찮을 것이다’, ‘상대방도 싫어하지 않았을 것이다’라고 해석하는 과정에서 상대방의 의사를 제대로 확인하지 않는 문제가 생길 수 있다는 것을 알게 되었습니다. 자신의 의도와 상대방이 실제로 경험하는 피해는 서로 다를 수 있다는 점도 중요하게 느껴졌습니다.",
    "피해자의 관점에서 사건을 생각해보는 과정도 의미가 있었습니다. 성적인 침해는 사건이 끝난 뒤에도 불안, 두려움, 수치심, 대인관계의 어려움 등 다양한 영향을 남길 수 있다는 점을 생각하게 되었습니다. 행동을 한 사람의 입장에서는 짧은 순간일 수 있지만 피해자에게는 오랜 기간 영향을 미칠 수 있다는 점을 가볍게 생각해서는 안 된다고 느꼈습니다.",
    "앞으로는 상대방의 의사와 경계를 추측하지 않고 존중하는 것을 기본적인 행동원칙으로 삼겠습니다. 상대방이 불편함을 표현하거나 명확한 동의가 확인되지 않는 상황에서는 행동을 중단하겠습니다.",
    "또한 자신의 욕구나 감정을 상대방이 해결해 주어야 하는 문제처럼 생각하지 않고 스스로 관리해야 할 책임이 있다는 점을 기억하겠습니다. 반복적으로 위험한 생각이나 행동충동이 나타나는 경우 혼자 해결하려 하지 않고 전문적인 상담이나 도움을 이용하는 것도 필요하다고 생각합니다.",
    "이번 교육을 통해 재범을 예방한다는 것은 처벌이 두려워 행동하지 않는 것에 그치는 것이 아니라 상대방을 독립된 권리와 의사를 가진 사람으로 존중하는 태도를 일상에서 실천하는 것이라고 생각하게 되었습니다.",
  ],
  "digital-sexual-crime": [
    "이번 디지털성범죄 재범방지교육을 통해 온라인과 스마트폰에서 이루어지는 행동도 현실에서의 행동과 마찬가지로 다른 사람에게 심각한 피해를 줄 수 있다는 점을 다시 생각하게 되었습니다. 특히 촬영뿐 아니라 저장, 전송, 게시, 합성, 소지와 시청 등 여러 행동이 디지털성범죄와 관련될 수 있다는 내용을 배우면서 디지털 환경에서의 책임에 대해 더 구체적으로 생각하게 되었습니다.",
    "가장 기억에 남은 것은 동의와 통제권에 대한 내용이었습니다. 어떤 촬영물이나 이미지가 처음에는 동의하에 만들어졌다고 하더라도 그것을 다른 사람에게 전달하거나 공개하는 것까지 동의한 것은 아닐 수 있습니다. 한 번의 동의가 이후 모든 이용에 대한 동의를 의미하지 않는다는 점을 분명하게 이해하게 되었습니다.",
    "디지털성범죄의 피해는 자료가 복제되고 재전송될 수 있다는 특성 때문에 더욱 장기적으로 이어질 수 있다는 점도 중요하게 느껴졌습니다. 한 번 온라인에 유포된 자료는 완전히 회수하기 어려울 수 있고 피해자는 언제 어디에서 다시 확산될지 모른다는 불안감을 지속적으로 경험할 수 있습니다. 단순히 화면 속 자료라고 생각했던 행동이 실제 사람의 삶에 오랜 피해를 남길 수 있다는 점을 생각하게 되었습니다.",
    "또한 ‘다른 사람들도 보는 자료니까 괜찮다’, ‘내가 직접 촬영한 것이 아니다’, ‘저장만 했을 뿐이다’와 같은 생각이 자신의 행동을 가볍게 평가하게 만드는 인지적 왜곡이 될 수 있다는 점을 배웠습니다. 다른 사람이 먼저 행동했다는 사실이 제 행동의 책임을 없애주는 것은 아니라는 점도 중요하다고 느꼈습니다.",
    "재범을 예방하기 위해서는 의지만으로 버티기보다 위험한 행동으로 이어지는 접근통로를 관리하는 것이 필요하다고 생각합니다. 문제가 되는 사이트나 계정, 채팅방 등에 반복적으로 접근하는 습관이 있다면 차단하고, 관련 자료를 찾거나 저장하는 행동 자체를 중단해야 합니다.",
    "앞으로 온라인에서 성적인 이미지나 영상을 접했을 때 그 자료의 출처와 상대방의 동의를 가볍게 생각하지 않겠습니다. 다른 사람에게 전달하거나 저장하기 전에 그 행동이 상대방의 권리와 통제권을 침해할 수 있는지 생각하겠습니다.",
    "이번 교육을 통해 디지털 공간이라고 해서 책임이 가벼워지는 것이 아니라는 것을 배웠습니다. 앞으로는 온라인에서의 행동도 현실에서 다른 사람을 직접 대할 때와 동일한 책임감을 가지고 선택하겠습니다. 위험한 행동이 반복될 가능성이 있다고 느껴진다면 접근환경을 바꾸고 필요한 경우 상담이나 전문적인 도움도 적극적으로 이용하겠습니다.",
  ],
  drug: [
    "이번 교육을 통해 약물 문제를 단순히 의지가 약해서 발생하는 문제라고 생각하는 것이 충분하지 않다는 것을 알게 되었습니다. 약물 사용은 뇌의 보상체계와 학습, 갈망, 주변 환경과 밀접하게 연결될 수 있고 특정 사람이나 장소, 감정 등이 다시 사용하고 싶은 욕구를 일으키는 신호가 될 수 있다는 점을 이해하게 되었습니다.",
    "특히 재사용이 갑자기 일어나는 것이 아니라 그 이전부터 위험신호가 나타날 수 있다는 점이 중요하게 느껴졌습니다. 스트레스가 심해지거나 잠을 제대로 자지 못하고, 과거 약물을 함께 사용했던 사람과 다시 연락하거나 관련 장소에 접근하는 등의 행동이 위험을 높일 수 있다는 생각이 들었습니다.",
    "따라서 단순히 ‘앞으로 하지 않겠다’고 다짐하는 것만으로는 충분하지 않고 고위험 상황을 구체적으로 파악해야 한다고 생각합니다. 연락처를 정리하고 위험한 관계와 장소를 피하며, 갈망이 생겼을 때 혼자 견디기보다 도움을 요청할 수 있는 사람과 기관을 미리 정해두는 것이 필요합니다.",
    "약물 사용으로 인해 발생할 수 있는 신체적·정신적 문제뿐 아니라 가족관계, 직업, 경제적 문제와 법적 책임까지 생각하면서 한 번의 선택이 삶의 여러 영역에 영향을 줄 수 있다는 것도 다시 느꼈습니다.",
    "앞으로는 갈망이 생기는 것을 실패라고 생각하지 않고 위험신호로 받아들이겠습니다. 갈망이 나타나면 행동으로 옮기기 전에 장소를 이동하고, 신뢰할 수 있는 사람에게 연락하며, 필요하다면 전문적인 치료와 상담을 이용하겠습니다.",
    "이번 교육을 통해 재발과 재범을 예방하기 위해서는 생활 전체를 안정적으로 관리하는 것이 중요하다고 느꼈습니다. 수면, 스트레스, 인간관계와 일상생활을 관리하면서 약물과 연결된 환경에서 거리를 두고 회복을 위한 행동을 지속하겠습니다.",
  ],
  gambling: [
    "이번 교육을 들으며 도박에서 가장 경계해야 할 생각 중 하나가 손실을 다시 도박으로 회복하려는 생각이라는 것을 느꼈습니다. 돈을 잃었을 때 ‘이번 한 번만 더 하면 찾을 수 있다’는 생각이 들 수 있지만 그 생각 때문에 더 큰 손실이 발생하고 다시 그것을 만회하기 위해 도박을 반복하는 악순환이 만들어질 수 있다는 점을 이해하게 되었습니다.",
    "또한 우연에 의해 결정되는 결과를 자신의 경험이나 감각으로 예측할 수 있다고 믿는 것도 위험한 생각일 수 있다는 것을 알게 되었습니다. 몇 번의 성공 경험이 앞으로의 결과까지 예측할 수 있다는 근거가 되는 것은 아니며 과거의 손실 역시 다음 도박의 성공확률을 높여주는 것은 아닙니다.",
    "도박 문제는 금전적인 손실에만 그치지 않고 가족에게 거짓말을 하거나 돈을 빌리고, 일상생활과 직업에 영향을 미치는 등 여러 문제로 확대될 수 있다는 점도 생각하게 되었습니다.",
    "재발을 예방하려면 도박을 하고 싶은 순간마다 의지로 참는 것보다 돈과 도박에 접근하기 어려운 환경을 만드는 것이 중요하다고 느꼈습니다. 도박 관련 앱과 사이트를 차단하고 불필요한 대출이나 현금 접근을 제한하며 필요한 경우 가족 등 신뢰할 수 있는 사람에게 경제관리에 대한 도움을 요청하겠습니다.",
    "스트레스나 무료함을 도박으로 해결하지 않고 운동이나 취미 등 다른 활동을 찾는 것도 필요하다고 생각합니다. 특히 돈을 잃은 뒤에는 그것을 빨리 되찾으려 하지 않고 손실을 받아들이는 것이 더 큰 손실을 막는 방법이라는 점을 기억하겠습니다.",
    "이번 교육을 통해 도박을 하지 않는다는 목표만 세우는 것이 아니라 도박으로 이어지는 생각과 환경을 함께 바꾸어야 한다는 것을 배웠습니다. 앞으로 위험신호가 나타나면 숨기지 않고 주변에 알리고 필요한 도움을 받으며 재발과 그에 따른 문제행동을 예방하겠습니다.",
  ],
  fraud: [
    "이번 사기범죄 재범방지교육을 통해 경제적인 거래나 약속에서 상대방에게 정확한 정보를 제공하고 책임 있게 행동하는 것이 얼마나 중요한지 다시 생각하게 되었습니다. 특히 사기와 단순한 채무불이행을 구분하는 내용을 통해 처음부터 상대방을 속이려는 행위와 이후 사정으로 약속을 지키지 못하는 문제를 구분해서 이해할 필요가 있다는 것을 배웠습니다.",
    "사건을 자신의 입장에서만 생각하면 ‘나도 어려운 상황이었다’, ‘나중에는 갚으려고 했다’는 생각을 하게 될 수 있지만 피해자의 입장에서는 잘못된 정보를 믿고 재산을 처분하거나 돈을 건넸다는 사실 자체가 큰 피해가 될 수 있다는 점을 생각하게 되었습니다.",
    "특히 경제적인 압박이 커질수록 문제를 해결하기 위해 또 다른 거짓말이나 무리한 약속을 하는 악순환이 생길 수 있다는 점이 기억에 남았습니다. 당장의 문제를 숨기기 위해 새로운 사람에게 돈을 빌리거나 사실과 다른 설명을 한다면 오히려 문제가 더 커질 수 있습니다.",
    "앞으로 경제적인 문제가 생겼을 때 상황을 숨기거나 상대방에게 확인되지 않은 내용을 약속하지 않겠습니다. 계약이나 거래에서는 상대방이 판단하는 데 중요한 정보를 사실대로 전달하고 제가 실제로 이행할 수 있는 범위 안에서만 약속하겠습니다.",
    "또한 급한 경제적 상황에서는 혼자 판단하지 않고 신뢰할 수 있는 사람과 상황을 공유하고 합법적인 해결방법을 확인하겠습니다. 중단하고, 공개하고, 확인하는 과정을 습관화하여 순간적인 선택으로 문제가 확대되지 않도록 하겠습니다.",
    "피해가 발생한 경우에는 책임을 회피하거나 합리화하기보다 가능한 범위에서 피해회복을 위해 노력하는 태도도 필요하다고 생각합니다. 이번 교육을 통해 재범방지는 단순히 거짓말을 하지 않는다는 다짐이 아니라 경제적 위기상황에서 선택할 수 있는 합법적인 대안을 미리 준비하는 과정이라는 것을 배웠습니다.",
  ],
  "voice-phishing": [
    "이번 보이스피싱 재범방지교육을 통해 보이스피싱 범죄가 단순히 전화를 걸어 사람을 속이는 행위만을 의미하는 것이 아니라 여러 역할이 연결되어 작동하는 범죄구조라는 점을 알게 되었습니다. 현금을 전달하거나 수거하는 역할, 계좌나 접근수단을 제공하는 행위 등 자신에게는 일부 업무처럼 보이는 행동도 전체 범죄과정에서는 중요한 역할을 할 수 있다는 점을 생각하게 되었습니다.",
    "특히 전체 범죄구조를 정확히 알지 못했다는 것과 자신의 행동이 범죄에 아무런 역할을 하지 않았다는 것은 다른 문제라는 점이 기억에 남았습니다. 어떤 일을 제안받았을 때 단순히 상대방의 설명만 믿는 것이 아니라 정상적인 일인지 확인하는 과정이 필요하다는 것을 느꼈습니다.",
    "비정상적으로 높은 수익을 제시하면서 업무내용은 명확하지 않거나, 현금을 대신 받아 전달하라고 하고, 타인의 계좌를 이용하거나 금융 관련 수단을 전달하도록 요구하는 상황은 위험신호로 생각해야 한다는 점도 배웠습니다.",
    "앞으로 구직이나 부업을 알아볼 때에는 급여가 높다는 이유만으로 판단하지 않고 회사와 업무내용을 확인하겠습니다. 업무의 목적이나 돈의 출처를 제대로 설명하지 못하거나 정상적인 채용절차 없이 메신저로만 지시하는 경우에는 행동하지 않고 먼저 확인하겠습니다.",
    "또한 ‘시키는 대로 했을 뿐이다’, ‘정확히 몰랐다’는 생각으로 위험신호를 지나치지 않겠습니다. 의심스러운 상황에서는 즉시 행동을 멈추고 연락을 중단한 뒤 가족이나 신뢰할 수 있는 사람과 상황을 공유하겠습니다.",
    "이번 교육을 통해 중요한 것은 범죄 제안을 완벽하게 구별할 수 있다고 자신하는 것이 아니라 조금이라도 이상한 신호가 있을 때 행동하기 전에 멈추고 확인하는 습관을 만드는 것이라고 생각하게 되었습니다. 앞으로 고수익이라는 말이나 급하게 결정하도록 만드는 제안에 흔들리지 않고 정상적인 절차와 합법적인 소득활동을 선택하겠습니다.",
  ],
  "digital-crime": [
    "이번 디지털범죄 재범방지교육을 통해 온라인에서 하는 행동도 현실과 동일하게 책임이 따른다는 점을 다시 생각하게 되었습니다. 인터넷에서는 상대방이 눈앞에 보이지 않고 버튼 몇 번만 누르면 행동이 이루어지기 때문에 실제 행동보다 가볍게 생각하기 쉽지만 그 결과는 현실의 사람과 사회에 영향을 줄 수 있다는 점을 알게 되었습니다.",
    "특히 익명성이나 거리감 때문에 평소라면 하지 않을 행동을 온라인에서는 쉽게 할 수 있다는 점을 돌아보게 되었습니다. 다른 사람이 하고 있다는 이유나 인터넷에서 흔히 볼 수 있다는 이유만으로 자신의 행동까지 정당화되는 것은 아니라는 생각이 들었습니다.",
    "온라인에서 자료를 공유하거나 다른 사람의 정보에 접근할 때에도 그 정보가 어떻게 만들어졌고 내가 그것을 이용할 권한이 있는지 생각해야 합니다. 단순한 호기심이나 재미로 시작한 행동도 반복되면서 더 위험한 행동으로 이어질 수 있기 때문에 초기 단계에서 중단하는 것이 중요하다고 느꼈습니다.",
    "앞으로 온라인에서 행동하기 전에 ‘이 행동을 내 이름을 공개한 상태에서도 할 수 있는가’, ‘상대방이 직접 앞에 있어도 같은 행동을 할 수 있는가’, ‘이 행동으로 피해를 보는 사람이 있는가’를 한 번 더 생각해보겠습니다.",
    "또한 위험한 사이트나 커뮤니티, 계정 등을 반복적으로 이용하는 것이 문제행동과 연결된다면 접근 자체를 제한하겠습니다. 온라인 사용시간과 이용환경을 관리하고 충동적으로 행동하지 않도록 일정한 중단시간을 두겠습니다.",
    "이번 교육을 통해 디지털 환경에서도 준법의식과 타인의 권리에 대한 존중이 필요하다는 것을 배웠습니다. 앞으로 온라인에서의 행동을 가볍게 생각하지 않고 현실에서와 동일한 책임감을 가지고 행동하겠습니다.",
  ],
  "defamation-insult": [
    "이번 교육을 통해 온라인에서 글을 작성하거나 댓글을 남기는 행동이 순간적으로는 아주 간단하지만 상대방에게 미치는 영향과 그에 따른 책임은 결코 가볍지 않을 수 있다는 것을 알게 되었습니다.",
    "특히 온라인상의 문제행동이 단순히 화가 나서만 발생하는 것이 아니라 즉시 글을 올릴 수 있는 환경, 자신의 판단이 맞다는 확신, 다른 사람의 공감이나 반응에서 얻는 보상 등이 함께 작용할 수 있다는 내용이 기억에 남았습니다. 화가 난 순간 바로 게시물을 작성할 수 있기 때문에 생각을 수정할 시간을 갖지 못한 채 행동하게 될 수 있다는 점을 이해하게 되었습니다.",
    "표현의 자유가 중요하지만 내가 하고 싶은 말을 무엇이든 아무 방식으로나 표현할 수 있다는 의미는 아니라는 점도 생각하게 되었습니다. 사실관계를 제대로 확인하지 않은 내용을 단정적으로 작성하거나 상대방을 비하하고 모욕하는 표현을 사용하는 것은 다른 사람에게 피해를 줄 수 있습니다.",
    "앞으로는 감정이 올라온 상태에서 바로 글이나 댓글을 게시하지 않겠습니다. 먼저 멈추고 사실인지 확인한 뒤 꼭 공개적으로 표현해야 하는 내용인지 생각하겠습니다. 문제가 있다면 필요한 범위 안에서 표현하고, 공개적인 공격보다는 신고나 민원 등 공식적인 방법을 이용하겠습니다.",
    "특히 게시하기 전 ‘사실이 확인되었는가’, ‘이 표현이 꼭 필요한가’, ‘불필요하게 많은 사람에게 공개하는 것은 아닌가’를 확인하는 습관을 만들겠습니다. 이미 작성한 글이라도 감정적으로 작성했다는 생각이 들면 게시하기 전에 다시 읽어보겠습니다.",
    "이번 교육을 통해 책임 있는 표현은 말을 하지 않는 것이 아니라 사실과 타인의 권리를 고려하여 적절한 방법으로 표현하는 것이라는 생각을 하게 되었습니다. 앞으로 온라인에서도 상대방이 실제 사람이라는 점을 잊지 않고 책임 있게 의사소통하겠습니다.",
  ],
  "legal-compliance-awareness": [
    "이번 준법의식교육을 통해 법을 지킨다는 것이 단순히 처벌을 피하기 위한 행동만을 의미하는 것은 아니라는 점을 생각하게 되었습니다. 사회에서 함께 생활하기 위해서는 서로 지켜야 할 기준이 필요하고 법과 규칙은 개인의 자유뿐 아니라 다른 사람의 권리와 안전을 보호하기 위한 역할도 한다는 것을 다시 이해하게 되었습니다.",
    "과거에는 어떤 행동을 판단할 때 ‘이 정도는 괜찮겠지’, ‘다른 사람도 하는데 문제가 되겠나’, ‘한 번 정도는 괜찮을 것이다’라고 생각할 수 있었지만 이러한 생각이 반복되면 자신의 기준으로 규칙을 예외 처리하는 습관이 만들어질 수 있다는 점을 생각하게 되었습니다.",
    "특히 결과가 나쁘지 않았다는 이유로 행동까지 안전하거나 올바른 것이 되는 것은 아니라는 점이 기억에 남았습니다. 과거에 같은 행동을 하고도 문제가 발생하지 않았다는 경험이 오히려 다음 행동을 쉽게 만들 수 있기 때문에 결과보다는 행동 자체가 적절했는지를 판단해야 한다고 생각합니다.",
    "준법행동을 지속하기 위해서는 문제가 생긴 순간에만 다짐하기보다 일상에서 작은 규칙부터 지키는 습관을 만드는 것이 중요하다고 느꼈습니다. 급하거나 불편하다는 이유로 규칙을 무시하지 않고, 잘 모르는 상황에서는 제 생각대로 판단하기보다 정확한 기준을 먼저 확인하겠습니다.",
    "또한 자신의 행동에 문제가 생겼을 때 환경이나 다른 사람에게만 책임을 돌리지 않고 제가 선택한 부분이 무엇인지 돌아보는 태도가 필요하다고 생각합니다. 책임을 인정하는 것은 자신을 비난하기 위한 것이 아니라 같은 행동을 반복하지 않기 위해 바꿀 수 있는 부분을 찾는 과정이라고 생각합니다.",
    "앞으로 법이나 규칙을 지켜야 하는 상황에서 당장의 편리함과 이익만을 기준으로 판단하지 않고 그 행동이 다른 사람과 사회에 어떤 영향을 줄 수 있는지 함께 생각하겠습니다. 애매한 상황에서는 행동부터 하고 나중에 확인하기보다 먼저 확인한 뒤 행동하겠습니다.",
    "이번 교육을 통해 준법의식은 교육을 한 번 받았다고 완성되는 것이 아니라 일상적인 선택을 통해 만들어지는 태도라는 생각을 하게 되었습니다. 앞으로 작은 선택에서도 스스로 정한 원칙을 지키고, 잘못된 행동을 합리화하지 않으며 책임 있는 행동을 반복하는 것이 재범을 예방하는 가장 기본적인 방법이라고 생각합니다.",
  ],
};
function EducationReviewBody({ category, identity }: { category: PreventionDocumentCategory; identity: PreventionDocumentIdentity }) {
  const fallbackCategory = category === "property-crime" ? "fraud" : "violence";
  const questions = educationReviewQuestions[category] || educationReviewQuestions[fallbackCategory] || [];
  const examples = educationReviewExamples[category] || educationReviewExamples[fallbackCategory] || [];
  const title = category === "prostitution" ? "성매매 재범방지교육 교육소감문" : "교육 소감문";
  return <><DocumentHeader title={title} /><div className="document-notice mt-5 rounded-xl p-4 text-sm font-semibold leading-7"><p className="font-bold">교육 소감문 작성 안내</p><p className="mt-2">아래 소감문은 교육내용을 바탕으로 작성 방법을 이해할 수 있도록 제공하는 예시자료입니다. 예시문을 그대로 복사하기보다 교육을 통해 새롭게 알게 된 내용과 본인의 경험, 잘못된 판단, 앞으로의 재범방지 계획을 직접 작성하시기 바랍니다.</p><p className="mt-2">소감문에는 사건의 구체적인 내용을 모두 기재할 필요는 없습니다. 다만 ① 교육에서 새롭게 알게 된 점, ② 자신의 생각이나 행동에서 돌아보게 된 부분, ③ 다시 같은 행동을 하지 않기 위한 구체적인 실천방법을 자신의 상황에 맞게 작성하면 보다 충실한 교육 소감문을 작성할 수 있습니다.</p><p className="mt-2">소감문은 가능하면 본인이 직접 수기로 작성하는 것을 권장합니다. 아래 작성 질문에 먼저 답을 정리한 뒤, 그 내용을 바탕으로 본인의 말로 작성해 주세요.</p></div><Section title="1. 작성자 인적사항"><IdentityTable identity={identity} /></Section><Section title="2. 작성 질문"><ol className="list-decimal pl-5">{questions.map((question) => <li key={question}>{question}</li>)}</ol></Section><Section title="3. 소감문 예시"><div className="space-y-3">{examples.map((paragraph, index) => <HandwritingExample key={index} category={category} kind="education-review" text={paragraph} section="소감문 예시" index={index} />)}</div></Section><Section title="4. 직접 작성란"><p className="font-semibold text-slate-700">위 질문에 대한 답을 바탕으로 본인의 말로 작성해 주세요. 가능하면 수기로 작성하는 것을 권장합니다.</p><div className="space-y-5 text-slate-500">{Array.from({ length: 18 }).map((_, index) => <p key={index} className="border-b border-slate-300 pb-4">&nbsp;</p>)}</div><p className="mt-6">작성일: {identity.writtenDate || "20____년 ____월 ____일"}</p><Signature label="작성자" /></Section></>;
}

function renderSection(section: DocumentSection, category: PreventionDocumentCategory, kind: BasicPreventionDocumentKind) {
  const sampleText = [...(section.paragraphs ?? []), ...(section.items ?? [])].join(" ");
  return (
    <Section title={section.title}>
      {section.paragraphs?.map((text, index) => <p key={index}>{text}</p>)}
      {section.items && <ul className="list-disc pl-5">{section.items.map((text, index) => <li key={index}>{text}</li>)}</ul>}
      {sampleText && <HandwritingComment category={category} kind={kind} text={sampleText} section={section.title} index={0} />}
      {section.table && <table className="document-table"><tbody>{section.table.map((item) => <tr key={item}><td>{item}</td><td className="w-32 text-center">예 / 아니오</td></tr>)}</tbody></table>}
    </Section>
  );
}

function FullPreventionPlanBody({ body, identity, category, kind }: { body: string; identity: PreventionDocumentIdentity; category: PreventionDocumentCategory; kind: PreventionDocumentKind }) {
  const lines = body.split("\n");
  const title = lines[0] || "재발방지계획서";
  const rest = lines.slice(1).join("\n").trimStart();
  return <>
    <DocumentHeader title={title} />
    <div className="document-notice mt-5 rounded-xl p-4 text-sm font-semibold leading-7">{exampleNotice}</div>
    <Section title="1. 작성자 인적사항"><IdentityTable identity={identity} /></Section>
    <div className="mt-7"><AnnotatedWritingText category={category} kind={kind} text={rest} /></div>
  </>;
}

function CourseWritingMaterial({ body, identity }: { body: string; identity: PreventionDocumentIdentity }) {
  const [title, ...lines] = body.split("\n");
  return <>
    <DocumentHeader title={title} />
    <Section title="작성자 인적사항"><IdentityTable identity={identity} /></Section>
    <div className="mt-7 space-y-4 break-keep text-[15px] leading-relaxed">
      {lines.join("\n").trim().split(/\n{2,}/).map((block, index) => {
        if (block.startsWith("### ")) return <h3 key={index} className="pt-2 font-bold">{block.slice(4)}</h3>;
        if (block.startsWith("**") && block.endsWith("**")) {
          return <p key={index} className="font-bold">{block.slice(2, -2)}</p>;
        }
        if (block.startsWith("|")) {
          const rows = block.split("\n").map((row) => row.slice(1, -1).split("|").map((cell) => cell.trim()));
          const [headings, , ...entries] = rows;
          return <table key={index} className="document-table">
            <thead><tr>{headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
            <tbody>{entries.map(([period, activity, criterion]) => <tr key={period}>
              <th scope="row">{period}</th><td>{activity}</td><td>{criterion}</td>
            </tr>)}</tbody>
          </table>;
        }
        if (block.startsWith("- ")) return <ul key={index} className="list-disc pl-5">
          {block.split("\n").map((item) => <li key={item}>{item.slice(2)}</li>)}
        </ul>;
        return <p key={index} className="whitespace-pre-line">{block}</p>;
      })}
    </div>
  </>;
}

function DocumentBody({ category, kind, identity }: { category: PreventionDocumentCategory; kind: PreventionDocumentKind; identity: PreventionDocumentIdentity }) {
  const writingMaterial = courseWritingMaterials[category]?.[kind];
  if (writingMaterial) return <CourseWritingMaterial body={writingMaterial} identity={identity} />;
  const newCourseBody = newCourseDocumentBodies[category]?.[kind];
  if (newCourseBody) return <FullPreventionPlanBody body={newCourseBody} identity={identity} category={category} kind={kind} />;
  if (kind === "education-review") return <EducationReviewBody category={category} identity={identity} />;
  if (kind === "reflection-guide") return <EducationReviewBody category={category} identity={identity} />;
  const fullPlanBody = kind === "prevention-plan" ? fullPreventionPlanBodies[category] : undefined;
  if (fullPlanBody) return <FullPreventionPlanBody body={fullPlanBody} identity={identity} category={category} kind={kind} />;
  const content = getDocumentContent(category, kind);
  return <><DocumentHeader title={content.heading} /><div className="document-notice mt-5 rounded-xl p-4 text-sm font-semibold leading-7">{exampleNotice}</div><Section title="1. 작성자 인적사항"><IdentityTable identity={identity} /></Section><Section title="2. 작성 취지">{content.purpose.map((text, index) => <p key={index}>{text}</p>)}{content.purpose.length > 0 && <HandwritingComment category={category} kind={kind} text={content.purpose.join(" ")} section="작성 취지" index={0} />}</Section>{content.sections.map((section, index) => <div key={section.title}>{renderSection({ ...section, title: String(index + 3) + ". " + section.title }, category, kind)}</div>)}<Section title={String(content.sections.length + 3) + ". 향후 다짐"}>{content.closing.map((text, index) => <p key={index}>{text}</p>)}{content.closing.length > 0 && <HandwritingComment category={category} kind={kind} text={content.closing.join(" ")} section="향후 다짐" index={0} />}<p className="mt-6">작성일: {identity.writtenDate || "20____년 ____월 ____일"}</p><Signature label={content.signatureLabel} extra={content.extraSignature} /></Section></>;
}

function PreventionDocumentsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedCourseId = searchParams.get("courseId");
  const selected = getPreventionDocument(searchParams.get("type"), requestedCourseId);
  const categoryDocuments = useMemo(() => getPreventionDocumentsForCategory(selected.category, { includeAdvancedOnly: Boolean(selected.advancedOnly) }), [selected.category, selected.advancedOnly]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [identity, setIdentity] = useState<PreventionDocumentIdentity>({ name: "", birthDate: "", phoneNumber: "", address: "", writtenDate: "" });
  const [hasAccess, setHasAccess] = useState(false);
  const [pdfSaving, setPdfSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [member, setMember] = useState<User | null>(null);
  const [nameSaved, setNameSaved] = useState(true);
  const autoOutputStartedRef = useRef(false);
  const shouldAutoPrint = searchParams.get("print") === "1";
  const shouldAutoPdf = searchParams.get("pdf") === "1";
  const documentPaperRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const user = await requireAuthenticatedUser();
        const adminTargetUid = searchParams.get("adminUserId") || "";
        const adminAccess = isSuperAdmin(user);
        const targetUid = adminAccess && adminTargetUid ? adminTargetUid : user.uid;
        const lookupCourseId = requestedCourseId || selected.category;
        const enrollments = adminAccess && adminTargetUid ? [] : await getVerifiedUserEnrollments(user, lookupCourseId);
        const profile = await getUserProfile(targetUid).catch((profileError) => {
          console.error("[prevention-documents:user-profile]", profileError);
          return null;
        });
        const selectedFromType = getPreventionDocument(searchParams.get("type"), requestedCourseId);
        const eligibleEnrollment = enrollments.find((item) => isEnrollmentActive(item) && canAccessPreventionDocument(selectedFromType, item));
        const allowed = adminAccess || Boolean(eligibleEnrollment);
        if (cancelled) return;
        setHasAccess(allowed);
        const savedIdentity = buildDocumentIdentity(profile);
        setIdentity(savedIdentity);
        setNameSaved(Boolean(savedIdentity.name) && !adminAccess);
        if (targetUid === user.uid && !adminAccess) setMember(user);
        if (!allowed) {
          const message = "수강권 결제 후 이용할 수 있습니다.";
          setError(preventionDocumentCategoryLabels[selectedFromType.category] + " 수강권 보유자만 해당 작성자료를 확인할 수 있습니다.");
          router.replace(getPreventionDocumentsApplyHref(selectedFromType.category) + "&notice=" + encodeURIComponent(message));
        }
      } catch (err) {
        console.error(err);
        const message = err instanceof Error ? err.message : "";
        if (message === "AUTH_LOGIN_REQUIRED") {
          router.replace("/login?next=" + encodeURIComponent(window.location.pathname + window.location.search));
          return;
        }
        if (!cancelled) setError("작성자료 이용 권한을 확인하지 못했습니다.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => { cancelled = true; };
  }, [router, searchParams, requestedCourseId]);

  const recordMaterialOutput = async (action: "print" | "pdf") => {
    try {
      const apiBaseUrl = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL?.replace(/\/$/, "");
      if (!apiBaseUrl) return;
      const user = await requireAuthenticatedUser();
      const idToken = await user.getIdToken();
      await fetch(apiBaseUrl + "/api/document-output-log", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + idToken,
        },
        body: JSON.stringify({
          action,
          documentKind: "material",
          documentKey: "material:" + selected.id,
          courseId: requestedCourseId || selected.category,
          documentType: selected.kind,
          documentTitle: selected.title,
          materialId: selected.id,
          materialTitle: selected.title,
          sourcePath: typeof window !== "undefined" ? window.location.pathname + window.location.search : "",
        }),
      });
    } catch (logError) {
      console.error("[prevention-documents:document-output-log]", logError);
    }
  };

  const recordOutput = (action: "print" | "pdf") => {
    trackEvent("material_download", { method: action, material_id: selected.id, material_name: selected.title });
    void recordMaterialOutput(action);
  };

  const printDocument = () => {
    trackEvent("material_download", { method: "print", material_id: selected.id, material_name: selected.title });
    void recordMaterialOutput("print");
    const previousTitle = document.title;
    document.title = selected.title.replace(/\s+/g, "_");
    window.setTimeout(() => window.print(), 0);
    window.setTimeout(() => { document.title = previousTitle; }, 800);
  };

  const renderDocumentPdfImage = async () => {
    const paper = documentPaperRef.current;
    if (!paper) throw new Error("저장할 작성자료 정보가 없습니다.");

    const { default: html2canvas } = await import("html2canvas");
    const snapshot = paper.cloneNode(true) as HTMLElement;
    snapshot.style.position = "fixed";
    snapshot.style.left = "0";
    snapshot.style.zIndex = "-2147483647";
    snapshot.style.top = "0";
    snapshot.style.pointerEvents = "none";
    snapshot.style.width = "210mm";
    snapshot.style.maxWidth = "210mm";
    snapshot.style.minHeight = "297mm";
    snapshot.style.margin = "0";
    snapshot.style.padding = "20mm 20mm 18mm";
    snapshot.style.boxShadow = "none";
    snapshot.style.borderRadius = "0";
    snapshot.style.overflow = "visible";
    snapshot.style.backgroundColor = "#ffffff";
    snapshot.style.color = "#0f172a";

    [snapshot, ...Array.from(snapshot.querySelectorAll<HTMLElement>("*"))].forEach((element) => {
      element.style.boxShadow = "none";
      element.style.textDecorationColor = "currentColor";
    });

    snapshot.querySelectorAll<HTMLElement>(".document-footer").forEach((footer) => footer.remove());
    snapshot.querySelectorAll<HTMLElement>("p, li").forEach((text) => {
      text.style.wordBreak = "keep-all";
      text.style.overflowWrap = "normal";
    });

    document.body.appendChild(snapshot);
    try {
      normalizeCanvasColors(snapshot);
      await inlineImages(snapshot);
      await document.fonts.ready;
      const width = snapshot.offsetWidth;
      const height = Math.max(snapshot.offsetHeight, snapshot.scrollHeight);
      // Keep long annotated reference documents within the canvas size limit.
      const scale = Math.min(2, 15000 / height, Math.sqrt(16_000_000 / (width * height)));
      const canvas = await html2canvas(snapshot, {
        backgroundColor: "#ffffff",
        scale,
        useCORS: false,
        allowTaint: false,
        logging: false,
        width,
        height,
        windowWidth: width,
        windowHeight: height,
        imageTimeout: 4000,
        ignoreElements: (element) => element.parentElement === document.body && element !== snapshot && element.tagName !== "STYLE",
      });
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("PDF 이미지를 생성하지 못했습니다.")), "image/jpeg", 0.95));
      return { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
    } finally {
      snapshot.remove();
    }
  };

  const pdfOptions = { footerLeft: "리셋재범방지교육센터", pageNumbers: true };
  const pdfFileName = () => `${sanitizeFilePart(identity.name || "회원")}_${sanitizeFilePart(selected.title)}_${formatCompactDate(new Date())}.pdf`;

  const makePdfFile = async () => {
    if (!hasAccess || pdfSaving || sharing) return null;
    setSharing(true);
    setError("");
    try {
      const image = await renderDocumentPdfImage();
      void recordMaterialOutput("pdf");
      return new File([createPdfFromJpeg(image.bytes, image.width, image.height, pdfOptions)], pdfFileName(), { type: "application/pdf" });
    } catch (shareError) {
      console.error(shareError);
      setError("보낼 파일을 만들지 못했습니다. PDF로 저장을 눌러 주세요.");
      return null;
    } finally {
      setSharing(false);
    }
  };

  const savePdfFile = async () => {
    if (!hasAccess || pdfSaving) return;
    setPdfSaving(true);
    setError("");
    try {
      trackEvent("material_download", { method: "pdf", material_id: selected.id, material_name: selected.title });
      const image = await renderDocumentPdfImage();
      await downloadPdfFromJpeg(image.bytes, image.width, image.height, pdfFileName(), pdfOptions);
      void recordMaterialOutput("pdf");
    } catch (downloadError) {
      console.error(downloadError);
      setError(downloadError instanceof Error ? downloadError.message : "PDF 파일 저장 중 오류가 발생했습니다.");
    } finally {
      setPdfSaving(false);
    }
  };

  useEffect(() => {
    if (loading || !hasAccess || autoOutputStartedRef.current) return;
    if ((!shouldAutoPrint && !shouldAutoPdf) || isFormKind(selected.kind)) return;
    autoOutputStartedRef.current = true;
    const timer = window.setTimeout(() => {
      if (shouldAutoPdf) {
        void savePdfFile();
        return;
      }
      printDocument();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [loading, hasAccess, shouldAutoPrint, shouldAutoPdf, selected.id, selected.kind]);

  const field = (key: "name" | "birthDate" | "phoneNumber" | "address", label: string) => (
    <label><span className={styles.label}>{label}</span><input className={styles.input} value={identity[key]} onChange={(event) => setIdentity({ ...identity, [key]: event.target.value })} /></label>
  );

  const isForm = isFormKind(selected.kind);
  const paper = <article ref={documentPaperRef} className="document-print-area document-paper relative mx-auto max-w-[210mm] overflow-hidden bg-white px-[20mm] pb-[18mm] pt-[20mm] shadow-[0_20px_60px_rgba(15,23,42,0.12)] ring-1 ring-slate-200"><img src={centerLogoPath} alt="" aria-hidden="true" className="document-watermark pointer-events-none absolute left-1/2 top-[44%] z-0 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 select-none object-contain" /><div className="relative z-10"><DocumentBody category={selected.category} kind={selected.kind} identity={identity} /></div><DocumentFooter /></article>;

  return <main className="min-h-screen bg-[#F1F4FA] pb-10 print:bg-white print:p-0"><style>{isForm ? paperStyles : paperStyles + printStyles}</style>
    <div className={"no-print " + styles.flow + " " + styles.controls}>
      <div className={styles.wide}>
        <p><Link href="/dashboard/" className={styles.link}>← 내 강의실</Link></p>
        <h1>{selected.title}</h1>
        <p className={styles.lead}>{preventionDocumentCategoryLabels[selected.category]}에 들어 있는, 직접 쓰는 서류입니다. 결제 후 바로 쓰고 뽑을 수 있습니다.</p>
        {isForm ? null : <p className={styles.noticeBox}>{exampleNotice}</p>}
        {loading ? <p className={styles.noticeBox} role="status">서류를 준비하고 있습니다.</p> : null}
        {error && !loading ? <p className={styles.errorBox} role="alert">{error}</p> : null}
        {hasAccess ? <>
          {isFormKind(selected.kind) ? <FormDocument document={{ ...selected, kind: selected.kind }} identity={identity} user={member} autoOutput={shouldAutoPdf ? "pdf" : shouldAutoPrint ? "print" : ""} onOutput={recordOutput} referencePreview={paper} /> : <section className={styles.card}>
            <h2>서류에 들어갈 내용</h2>
            {member && nameSaved ? <>
              <div className={styles.identityRow}><span><span className={styles.identityLabel}>이름</span> <strong>{identity.name}</strong></span></div>
              <p className={styles.small}>이름이 틀리면 <a href="tel:010-7727-8619" className={styles.link}>010-7727-8619</a>로 알려 주세요.</p>
            </> : null}
            {member ? <BirthDateEditor user={member} value={identity.birthDate} onSaved={(birthDate) => setIdentity((current) => ({ ...current, birthDate }))} /> : null}
            <div className={styles.fields + " " + styles.twoFields}>
              {member && nameSaved ? null : field("name", "이름")}
              {member ? null : field("birthDate", "생년월일")}
              {field("phoneNumber", "연락처")}
              {field("address", "주소")}
            </div>
            <p className={styles.hint}>연락처와 주소는 이 서류에만 들어가고 저장되지 않습니다. 비워 두고 손으로 써도 됩니다.</p>
            <DocumentOutput documentKey={selected.id + JSON.stringify(identity)} disabled={!hasAccess} busy={pdfSaving ? "pdf" : sharing ? "share" : ""} onPrint={printDocument} onPdf={() => void savePdfFile()} makeFile={makePdfFile} />
          </section>}
          {categoryDocuments.length > 1 ? <section className={styles.card}>
            <h2>같이 쓰는 서류</h2>
            <ul className={styles.rows}>{categoryDocuments.map((doc) => <li key={doc.id}><Link href={"/prevention-documents?type=" + encodeURIComponent(doc.id) + (requestedCourseId ? "&courseId=" + encodeURIComponent(requestedCourseId) : "")} className={styles.row} aria-current={doc.id === selected.id ? "true" : undefined}><span>{doc.title}</span><span className={styles.state}>{doc.id === selected.id ? "지금 보는 서류" : "쓰기"}</span></Link></li>)}</ul>
          </section> : null}
          {isForm ? null : <h2 className={styles.section}>미리보기</h2>}
        </> : null}
      </div>
    </div>
    {isForm ? null : <div className="mx-auto max-w-5xl px-4 print:px-0">{hasAccess ? paper : null}</div>}</main>;
}

export default function PreventionDocumentsPage() {
  return <Suspense fallback={<main className={styles.flow}><div className={styles.wide}><p className={styles.noticeBox}>서류를 준비하고 있습니다.</p></div></main>}><PreventionDocumentsContent /></Suspense>;
}
