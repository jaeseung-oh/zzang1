import type { Metadata } from "next";
import { homeCourseRank } from "@/lib/course/home-course-order";
import Link from "next/link";
import BusinessInquiry from "./components/business-inquiry";
import { buttonClass } from "@/app/components/ui/button-styles";
import MobileDocumentCarousel from "@/app/components/mobile-document-carousel";
import HomeDocumentShowcase from "@/app/components/home-document-showcase";
import HomePremiumIntro from "@/app/components/home-premium-intro";
import MobileCourseGrid from "@/app/components/mobile-course-grid";
import HomeSearchIntentGuide from "@/app/components/home-search-intent-guide";
import CourseGuideLink from "@/app/components/course-guide-link";
import { homeCourseIconLabel, publicCourseGuide } from "@/lib/course/public-course-guide";
import MobileHomePlanSelector from "@/app/components/mobile-home-plan-selector";
import MobileHomeLowerContent from "@/app/components/mobile-home-lower-content";
import DesktopHomeExperience from "@/app/components/desktop-home-experience";
import HomeReviews from "@/app/components/home-reviews";
import HomeSharedLower from "@/app/components/home-shared-lower";
import { homeFaqs } from "@/lib/faq/faq-content";
import { HomeColumns } from "@/app/components/columns/column-listing";
import {
  CourseRecommendation,
  IntentBanner,
} from "@/app/components/conversion-tools";
import {
  APPLICATION_PRICES,
  COUNSELING_PRODUCT_HIGHLIGHT,
  COUNSELING_PRODUCT_INCLUDES,
  formatApplicationKrw,
  prisonEducationProducts,
} from "@/lib/course/application-products";
import {
  getMainProductPair,
  platformCourseCategories,
  type CourseCategory,
} from "@/lib/course/platform-courses";
import { operatorInfoRows, siteInfo } from "@/lib/site-info";
import { DAILY_REFLECTION_FAQS } from "@/lib/course/daily-reflection-marketing";
import { COLUMNS_LINKED } from "@/lib/columns/visibility";

const homeTitle = "온라인 재범방지교육·양형자료 준비 | 리셋 재범방지교육센터";
const homeDescription =
  `${platformCourseCategories.length}개 사건유형별 온라인 재범방지교육·양형자료 준비. 기본과정 ${formatApplicationKrw(APPLICATION_PRICES.PREVENTION_BASIC)}부터, 약 1시간 이내 수강 및 이수 후 수료증 즉시 발급.`;

export const metadata: Metadata = {
  title: { absolute: homeTitle },
  description: homeDescription,
  alternates: { canonical: "/", types: { "application/rss+xml": "/rss.xml" } },
  openGraph: {
    title: homeTitle,
    description: homeDescription,
    url: "https://resetedu.kr/",
    siteName: "리셋 재범방지교육센터",
    locale: "ko_KR",
    type: "website",
  },
};

// 화면에 표시되는 기관명·주소·연락처와 같은 사실만 넣는다(docs/seo/SEO_GUIDE.md).
const organizationJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": "https://resetedu.kr/#organization",
    name: "리셋 재범방지교육센터",
    alternateName: ["리셋재범방지교육센터", "리셋에듀"],
    url: "https://resetedu.kr/",
    logo: "https://resetedu.kr/images/brand/logo-512.png",
    email: siteInfo.supportEmail,
    telephone: siteInfo.supportPhone,
    address: { "@type": "PostalAddress", streetAddress: siteInfo.address, addressCountry: "KR" },
    parentOrganization: {
      "@type": "Organization",
      name: siteInfo.businessName,
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://resetedu.kr/#website",
    name: "리셋 재범방지교육센터",
    alternateName: "리셋재범방지교육센터",
    url: "https://resetedu.kr/",
    inLanguage: "ko-KR",
    publisher: { "@id": "https://resetedu.kr/#organization" },
  },
];

const processFaqs = [
  ...DAILY_REFLECTION_FAQS,
  [
    "교육을 수료하면 어떤 자료를 받을 수 있나요?",
    "기본 수료과정에서는 온라인 교육과 수료증, 재발방지계획서, 실천계획서, 재범방지서약서를 즉시 확인·출력하거나 PDF로 저장할 수 있습니다. 계획서와 서약서는 본인이 작성하는 교육자료입니다.",
  ],
  [
    "기본 수료과정과 심화이수과정은 무엇이 다른가요?",
    "심화이수과정은 기본 수료과정 전체에 인지행동기반 재범방지교육, 준법의식 교육과 각 이수자료, 자기점검 자료 등을 추가한 과정입니다. 필요한 교육과 자료의 범위를 비교해 선택할 수 있습니다.",
  ],
  [
    "심리상담 종합과정은 일반 교육과정과 무엇이 다른가요?",
    "심화이수과정 전체에 서면 또는 유선 심리상담 한 가지 방식과 개인별 상담문서 작성을 결합한 과정입니다. 상담에서 확인된 내용과 제공된 사실을 담당자가 검토해 상담의견서와 기관탄원서를 작성합니다.",
  ],
  [
    "교육 수료증과 상담의견서는 언제 발급되나요?",
    "교육 수료증 등 양형자료는 즉시 확인·출력하거나 PDF로 저장할 수 있습니다. 상담의견서와 기관탄원서는 실제 상담 완료와 담당자의 내용 검토 후 발급됩니다.",
  ],
  [
    "교육자료를 수사기관이나 법원 등에 제출할 수 있나요?",
    "교육자료는 교육 참여와 재범방지 노력을 정리하는 자료로 활용할 수 있습니다. 제출 필요성과 평가 결과는 개별 사건의 내용 및 경찰·검찰·법원 등 제출기관의 판단에 따라 달라질 수 있습니다.",
  ],
] as const;

const useSteps = [
  ["과정 선택", "교육 내용과 제공자료를 확인합니다."],
  ["결제", "회원가입 후 원하는 과정을 결제합니다."],
  ["온라인 수강", "내 강의실에서 PC 또는 모바일로 교육을 수강합니다."],
  [
    "자료 확인",
    "온라인 즉시 수강 및 수료증 등 양형자료 즉시 출력·PDF 저장이 가능합니다.",
  ],
] as const;

const courseCopy: Record<string, { purpose: string; composition: string }> = {
  dui: {
    purpose:
      "음주와 운전이 연결되는 위험상황을 점검하고, 재발방지를 위한 구체적인 생활 기준을 세우는 교육입니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "violence-prevention": {
    purpose:
      "분노와 충동이 행동으로 이어지는 순간을 이해하고, 갈등 상황에서 멈추고 대처하는 방법을 연습합니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "gambling-relapse-prevention": {
    purpose:
      "도박 충동이 올라오는 상황을 살펴보고, 돈과 시간, 휴대폰 사용을 관리하는 기준을 정합니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "sexual-offense-prevention": {
    purpose:
      "동의와 경계, 피해 영향에 대한 이해를 바탕으로 재발 위험요인과 행동변화 방법을 학습합니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "prostitution-prevention": {
    purpose:
      "성매매로 이어질 수 있는 스트레스, 음주, 외로움, 야간 스마트폰 사용과 접근경로를 점검하고 차단 기준을 세우는 과정입니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "drug-rehab-prevention": {
    purpose:
      "재사용 위험상황과 갈망을 점검하고, 접근 차단과 도움 요청 계획을 세우는 과정입니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "digital-crime": {
    purpose:
      "온라인 행동과 위험한 디지털 사용 습관을 점검하고, 피해자 접촉 방지와 환경관리 계획을 세우는 과정입니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "fraud-prevention": {
    purpose:
      "거래 책임과 금전 의사결정 과정을 점검하고 재범방지 기준을 세우는 과정입니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "unlicensed-driving-prevention": {
    purpose:
      "면허 상태 확인과 차량 접근 차단 기준을 정리해 무면허운전을 반복하지 않도록 돕는 과정입니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "hangover-driving-prevention": {
    purpose:
      "전날 음주와 다음 날 운전 위험을 점검하고 숙취운전 예방 생활 기준을 세우는 과정입니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "obstruction-public-duty-prevention": {
    purpose:
      "공무 수행 과정에서 생긴 갈등과 분노 반응을 점검하고 안전한 의사소통과 적법한 해결 절차를 학습합니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "voice-phishing-prevention": {
    purpose:
      "보이스피싱 범죄 구조와 가담 위험요인을 점검하고, 유사한 범죄 제안을 차단하기 위한 실천 기준을 세우는 과정입니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "digital-sexual-crime-prevention": {
    purpose:
      "온라인 환경에서의 위험행동을 점검하고 책임 있는 디지털 행동과 재발방지 실천기준을 학습합니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
  "legal-compliance-awareness": {
    purpose:
      "법규 준수 태도와 생활 속 판단 기준을 점검하고 같은 문제가 반복되지 않도록 실천 기준을 세우는 과정입니다.",
    composition: "온라인 교육 및 수료증 등 제공자료 3종",
  },
};

const courseVisuals: Record<string, { label: string; imageSrc: string }> = {
  dui: {
    label: "음주 판단",
    imageSrc: "/images/resetedu-course-20260721-dui.jpg",
  },
  "violence-prevention": {
    label: "분노 조절",
    imageSrc: "/images/resetedu-course-20260721-violence.jpg",
  },
  "gambling-relapse-prevention": {
    label: "충동 관리",
    imageSrc: "/images/resetedu-course-20260721-gambling.jpg",
  },
  "sexual-offense-prevention": {
    label: "동의와 경계",
    imageSrc: "/images/resetedu-course-20260721-sexual-offense.jpg",
  },
  "prostitution-prevention": {
    label: "접근경로 차단",
    imageSrc: "/images/%EC%84%B1%EB%A7%A4%EB%A7%A4icon.png",
  },
  "drug-rehab-prevention": {
    label: "회복 계획",
    imageSrc: "/images/resetedu-course-20260721-drug.jpg",
  },
  "digital-crime": {
    label: "디지털 사용",
    imageSrc: "/images/resetedu-course-20260721-digital.jpg",
  },
  "fraud-prevention": {
    label: "거래 책임",
    imageSrc: "/images/%EC%82%AC%EA%B8%B0icon.png",
  },
  "unlicensed-driving-prevention": {
    label: "면허 확인",
    imageSrc: "/images/%EB%AC%B4%EB%A9%B4%ED%97%88%EC%9A%B4%EC%A0%84icon.png",
  },
  "hangover-driving-prevention": {
    label: "숙취 위험",
    imageSrc: "/images/%EC%88%99%EC%B7%A8%EC%9A%B4%EC%A0%84icon.png",
  },
  "obstruction-public-duty-prevention": {
    label: "안전한 갈등 대응",
    imageSrc: "/images/obstruction-public-duty-prevention-icon-v1.png",
  },
  "reckless-retaliatory-driving-prevention": {
    label: "운전 분노",
    imageSrc:
      "/images/%EB%82%9C%ED%8F%AD%EB%B3%B4%EB%B3%B5%EC%9A%B4%EC%A0%84ICON.png",
  },
  "defamation-insult-prevention": {
    label: "표현 책임",
    imageSrc: "/images/%EB%AA%85%EC%98%88%ED%9B%BC%EC%86%90icon.png",
  },
  "voice-phishing-prevention": {
    label: "범죄 제안 차단",
    imageSrc: "/images/%EB%B3%B4%EC%9D%B4%EC%8A%A4%ED%94%BC%EC%8B%B1ICON.png",
  },
  "digital-sexual-crime-prevention": {
    label: "디지털 경계",
    imageSrc:
      "/images/%EB%94%94%EC%A7%80%ED%84%B8%EC%84%B1%EB%B2%94%EC%A3%84ICON.png",
  },
  "legal-compliance-awareness": {
    label: "준법 기준",
    imageSrc: "/images/%EC%A4%80%EB%B2%95%EC%9D%98%EC%8B%9Dicon.png",
  },
  "property-crime-prevention": {
    label: "재산권 보호",
    imageSrc: "/images/%EC%9E%AC%EC%82%B0%EB%B2%94%EC%A3%84.png",
  },
  "gambling-venue-prevention": {
    label: "불법 도박장 재가담 예방",
    imageSrc: "/images/gambling-venue-prevention-icon.webp",
  },
  "corporate-crime-prevention": {
    label: "준법경영과 내부통제",
    imageSrc: "/images/corporate-crime-prevention-icon.webp",
  },
  "school-violence-prevention": {
    label: "학교폭력 예방",
    imageSrc: "/images/%ED%95%99%EA%B5%90%ED%8F%AD%EB%A0%A5.png",
  },
  "domestic-violence-prevention": {
    label: "가정폭력 예방",
    imageSrc: "/images/%EA%B0%80%EC%A0%95%ED%8F%AD%EB%A0%A5.png",
  },
};

const educationReviewImageSrc =
  "/images/%EA%B5%90%EC%9C%A1%EC%86%8C%EA%B0%90%EB%AC%B8.jpg";

// Course icons are shown at 44–72px. The originals are 1254px PNGs of 0.5–1.4MB each, so the
// home page loads 144px copies from /images/thumbs/ (originals stay for other pages).
const courseIconThumbs: Record<string, string> = {
  "/images/%EC%9E%AC%EC%82%B0%EB%B2%94%EC%A3%84.png": "/images/thumbs/property-crime-icon-144.png",
  "/images/%ED%95%99%EA%B5%90%ED%8F%AD%EB%A0%A5.png": "/images/thumbs/school-violence-icon-144.png",
  "/images/%EA%B0%80%EC%A0%95%ED%8F%AD%EB%A0%A5.png": "/images/thumbs/domestic-violence-icon-144.png",
  "/images/obstruction-public-duty-prevention-icon-v1.png": "/images/thumbs/obstruction-public-duty-icon-144.png",
  "/images/%EB%AC%B4%EB%A9%B4%ED%97%88%EC%9A%B4%EC%A0%84icon.png": "/images/thumbs/unlicensed-driving-icon-144.png",
  "/images/%EB%82%9C%ED%8F%AD%EB%B3%B4%EB%B3%B5%EC%9A%B4%EC%A0%84ICON.png": "/images/thumbs/reckless-driving-icon-144.png",
  "/images/%EB%AA%85%EC%98%88%ED%9B%BC%EC%86%90icon.png": "/images/thumbs/defamation-icon-144.png",
  "/images/%EC%A4%80%EB%B2%95%EC%9D%98%EC%8B%9Dicon.png": "/images/thumbs/legal-compliance-icon-144.png",
  "/images/%EC%88%99%EC%B7%A8%EC%9A%B4%EC%A0%84icon.png": "/images/thumbs/hangover-driving-icon-144.png",
  "/images/%EC%82%AC%EA%B8%B0icon.png": "/images/thumbs/fraud-icon-144.png",
};

function courseIconSrc(imageSrc: string) {
  return courseIconThumbs[imageSrc] ?? imageSrc;
}

function getCourseImageClass(imageSrc: string) {
  const lower = imageSrc.toLowerCase();
  return lower.includes("icon") || lower.endsWith(".png")
    ? "h-full w-full object-contain p-1"
    : "h-full w-full object-cover";
}

type DocumentSample = {
  title: string;
  label?: string;
  imageSrc?: string;
  privateNotice?: string;
  description?: string;
  tier?: "basic" | "advanced" | "counseling" | "prevention";
};

const legalComplianceCertificateImageSrc =
  "/images/%EC%A4%80%EB%B2%95%EC%9D%98%EC%8B%9D%EA%B5%90%EC%9C%A1%EC%88%98%EB%A3%8C%EC%A6%9D.png";

const documentSamples: readonly DocumentSample[] = [
  {
    title: "교육 수료증",
    label: "기본 수료 제공",
    imageSrc:
      "/images/%EC%88%98%EB%A3%8C%EC%A6%9D%20%EC%B5%9C%EC%8B%A0%EC%83%98%ED%94%8C.png",
    tier: "basic",
  },
  {
    title: "재발방지계획서",
    label: "기본 수료 제공",
    imageSrc: encodeURI("/재발방지계획서 최종.jpg"),
    tier: "prevention",
  },
  {
    title: "서약서",
    label: "기본 수료 제공",
    imageSrc: encodeURI("/서약서 최종.jpg"),
    tier: "prevention",
  },
  {
    title: "실천계획서",
    label: "기본 수료 제공",
    imageSrc: encodeURI("/실천계획서 최종.jpg"),
    tier: "prevention",
  },
  {
    title: "인지행동기반 재범방지교육 이수증",
    label: "심화·상담 제공",
    imageSrc:
      "/images/%EC%9D%B8%EC%A7%80%ED%96%89%EB%8F%99%EC%9D%B4%EC%88%98%EC%A6%9D%20%EC%83%98%ED%94%8C.png",
    tier: "advanced",
  },
  {
    title: "준법의식교육 수료증",
    label: "심화·상담 제공",
    imageSrc: legalComplianceCertificateImageSrc,
    tier: "advanced",
  },
  {
    title: "반성문 자기점검 및 작성 참고자료",
    label: "심화·상담 제공",
    tier: "advanced",
  },
  {
    title: "교육소감문",
    label: "심화·상담 제공",
    imageSrc: educationReviewImageSrc,
    tier: "advanced",
  },
  {
    title: "교육이수 상세내역서",
    label: "심화·상담 제공",
    imageSrc:
      "/images/%EA%B5%90%EC%9C%A1%EC%9D%B4%EC%88%98%EC%83%81%EC%84%B8%EB%82%B4%EC%97%AD%EC%84%9C.jpg",
    tier: "advanced",
  },
  {
    title: "재범방지 실천·성찰 일일기록지",
    label: "심리상담 종합과정 단독 제공",
    imageSrc: "/images/document-samples/daily-reflection-sample.svg",
    description:
      "매일의 성찰과 재범예방 실천을 날짜별로 기록하고 A4 PDF로 정리하는 회원 작성자료입니다. 미리보기는 실제 회원정보가 아닌 가상 작성 예시입니다.",
    tier: "counseling",
  },
  {
    title: "상담의견서",
    label: "심리상담 종합과정 제공",
    imageSrc:
      "/images/%EC%8B%AC%EB%A6%AC%EC%83%81%EB%8B%B4%EC%9D%98%EA%B2%AC%EC%84%9C%20%EC%83%98%ED%94%8C.png",
    description:
      "획일적인 문구가 아닌, 개인의 실제 상황·생활환경·재범방지 노력을 상담을 통해 구체적으로 반영한 맞춤형 상담의견서를 제공합니다.",
    tier: "counseling",
  },
  {
    title: "기관탄원서",
    label: "심리상담 종합과정 제공",
    imageSrc:
      "/images/%EA%B8%B0%EA%B4%80%ED%83%84%EC%9B%90%EC%84%9C%20%EC%83%98%ED%94%8C.png",
    description:
      "교육·상담 과정에서 확인된 변화와 재범방지 노력, 향후 실천계획 등을 종합적으로 반영하여 진정성 있는 기관탄원서를 작성·제공합니다.",
    tier: "counseling",
  },
] as const;

const basicDocumentCards = [
  ["온라인 재범방지교육", "사건 유형별 교육을 PC와 모바일로 수강합니다."],
  ["교육 수료증", "교육과정을 정상적으로 이수한 사실을 확인할 수 있는 자료"],
  [
    "재발방지계획서",
    "위험상황과 재발방지를 위한 구체적인 실천계획을 정리하는 자료",
  ],
  ["실천계획서", "교육 내용을 실제 생활에서 어떻게 실천할지 구체화하는 자료"],
  ["재범방지 서약서", "향후 재범방지를 위한 본인의 실천 의지를 정리하는 자료"],
] as const;

const advancedDocumentCards = [
  [
    "인지행동기반 재범방지교육 이수증",
    "인지행동기반 재범방지교육 이수 내용을 별도로 확인할 수 있는 자료",
    "/images/%EC%9D%B8%EC%A7%80%ED%96%89%EB%8F%99%EC%9D%B4%EC%88%98%EC%A6%9D%20%EC%83%98%ED%94%8C.png",
  ],
  [
    "준법의식교육 및 수료증",
    "준법 기준과 책임 인식 교육을 추가 이수하고 별도 이수증으로 확인할 수 있는 자료",
  ],
  [
    "반성문 자기점검 및 작성 참고자료",
    "사건유형별 가상사례를 참고해 본인의 행동과 재발방지 계획을 직접 점검하는 자료",
  ],
  [
    "교육소감문",
    "교육 후 느낀 점과 재발방지 실천계획을 직접 정리하는 자료",
    educationReviewImageSrc,
  ],
  [
    "교육이수 상세내역서",
    "교육과정 및 주요 학습내용을 보다 구체적으로 확인할 수 있는 자료",
    "/images/%EA%B5%90%EC%9C%A1%EC%9D%B4%EC%88%98%EC%83%81%EC%84%B8%EB%82%B4%EC%97%AD%EC%84%9C.jpg",
  ],
] as const;

const counselingDocumentCards = [
  [
    "재범방지 실천·성찰 일일기록지",
    "매일의 성찰과 재범예방 실천을 날짜별로 기록하고 A4 PDF로 정리하는 회원 작성자료",
  ],
  [
    "상담의견서",
    "개별 심리상담과 종합평가 내용을 바탕으로 작성·발급되는 상담 과정 추가 자료",
  ],
  [
    "상담내용을 반영한 기관 탄원서",
    "전문 심리상담 내용을 반영해 개인의 상황에 맞춰 작성·발급하는 자료",
  ],
] as const;

const planChoiceCards = [
  {
    title: "기본 수료과정",
    priceKey: "PREVENTION_BASIC" as const,
    badge: "기본 수료과정",
    subtitle: "",
    recommend: "재범방지교육 이수와 기본 양형자료를 준비하는 과정",
    description:
      "온라인 재범방지교육을 이수하고 수료증·재발방지계획서·실천계획서 등 기본 양형자료를 준비할 수 있는 과정입니다.",
    cta: "기본 수료과정 선택하기",
    href: "/courses",
    items: ["교육 수료증", "재발방지계획서", "실천계획서", "재범방지 서약서"],
  },
  {
    title: "심화이수과정",
    priceKey: "PREVENTION_ADVANCED" as const,
    badge: "기본 수료과정 전체 포함",
    subtitle: "",
    recommend:
      "기본 수료과정 전체를 포함하고, 인지행동·준법의식 교육과 이수자료를 추가로 제공하는 과정",
    description:
      "기본 수료과정의 모든 구성에 더해 인지행동기반 재범방지교육 및 이수증, 준법의식교육 및 수료증, 반성문 자기점검 및 작성 참고자료, 교육소감문, 교육이수 상세내역서까지 함께 준비할 수 있는 과정입니다. 심리상담 종합과정도 해당 자료를 포함합니다.",
    cta: "심화이수과정 선택하기",
    href: "/courses",
    items: [
      "인지행동기반 재범방지교육 이수증",
      "준법의식교육 수료증",
      "반성문 자기점검 및 작성 참고자료",
      "교육소감문",
      "교육이수 상세내역서",
    ],
  },
  {
    title: "심리상담 종합과정",
    priceKey: "COUNSELING_COMPREHENSIVE" as const,
    badge: "심화이수과정 전체 포함",
    subtitle: "",
    recommend:
      "심화이수과정 전체를 포함하고, 개별 심리상담과 맞춤형 상담문서 작성·발급을 추가한 과정",
    description:
      "전문 상담을 통해 사건에 대한 인식, 생활환경, 재발 위험요인 및 실제 재범방지 노력을 확인하고, 상담에서 확인된 내용을 바탕으로 개인별 상담의견서와 기관탄원서를 작성·발급하는 과정입니다. 상담은 서면 또는 유선 중 한 가지 방식을 선택할 수 있습니다.",
    cta: "상담과정 선택하기",
    href: "/courses",
    items: [
      "사건유형별 재범방지 실천·성찰 일일기록지",
      "매일의 재범예방 노력과 성찰을 직접 기록하고 PDF로 정리",
      "서면 또는 유선 심리상담 중 한 가지 방식 선택",
      "개인별 재범방지 상담의견서 작성·발급",
      "상담내용을 반영한 기관탄원서 작성·발급",
    ],
  },
] as const;

const operatorInfo = operatorInfoRows;

function SectionTitle({
  title,
  body,
  className = "",
}: {
  title: string;
  body?: string;
  className?: string;
}) {
  return (
    <div className={"keep-korean min-w-0 " + className}>
      <h2 className="text-[28px] font-black leading-tight text-slate-950 sm:text-4xl">
        {title}
      </h2>
      {body ? (
        <p className="mt-4 break-keep text-[17px] leading-8 text-slate-700 sm:text-lg sm:leading-9">
          {body}
        </p>
      ) : null}
    </div>
  );
}

function CourseCard({
  course,
  basicPrice,
  advancedPrice,
  counselingPrice,
}: {
  course: CourseCategory;
  basicPrice: string;
  advancedPrice: string;
  counselingPrice: string;
}) {
  const copy = courseCopy[course.id] || {
    purpose: course.summary,
    composition: "온라인 교육과 제공자료",
  };
  const visual = courseVisuals[course.id] || {
    label: "교육 과정",
    imageSrc: "/images/resetedu-logo-mark.png",
  };
  return (
    <article className="group flex h-full flex-col border border-slate-300 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#173968] hover:shadow-[0_18px_38px_rgba(15,23,42,0.12)] sm:p-6">
      <div className="flex items-start gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 sm:h-[72px] sm:w-[72px]">
          <img
            src={courseIconSrc(visual.imageSrc)}
            alt=""
            aria-hidden="true"
            className={getCourseImageClass(visual.imageSrc)}
          />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-black text-slate-500">{visual.label}</p>
          <h3 className="mt-1 break-keep text-[22px] font-black leading-snug text-slate-950">
            {course.title}
          </h3>
        </div>
      </div>
      <p className="mt-4 min-h-[88px] break-keep text-base leading-8 text-slate-700 sm:text-[17px]">
        {copy.purpose}
      </p>
      <div className="mt-auto pt-5">
        <Link
          href={"/courses/" + course.slug}
          className="inline-flex min-h-12 w-full items-center justify-between border border-slate-400 bg-white px-4 text-base font-black text-slate-950 transition group-hover:border-[#173968] group-hover:bg-[#173968] group-hover:!text-white"
        >
          <span>과정 자세히 보기</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

function DocumentDesk() {
  const basicDocuments = documentSamples.filter(
    (sample) => sample.tier === "basic" || sample.tier === "prevention",
  );
  const advancedDocuments = documentSamples.filter(
    (sample) => sample.tier === "advanced",
  );
  const counselingDocuments = documentSamples.filter(
    (sample) => sample.tier === "counseling",
  );
  return (
    <HomeDocumentShowcase
      basicDocuments={basicDocuments}
      advancedDocuments={advancedDocuments}
      counselingDocuments={counselingDocuments}
    />
  );
}

function PlanChoiceCard({ plan }: { plan: (typeof planChoiceCards)[number] }) {
  const isAdvanced = plan.title === "심화이수과정";
  const isCounseling = plan.title === "심리상담 종합과정";
  const price = formatApplicationKrw(APPLICATION_PRICES[plan.priceKey]);
  return (
    <Link
      href={plan.href}
      className={
        isCounseling
          ? "plan-card plan-card-counseling group block border-2 border-[#d3b271] bg-white p-6 shadow-[0_18px_45px_rgba(211,178,113,0.18)] transition hover:bg-[#fffdf7] focus:outline-none focus:ring-4 focus:ring-[#d3b271]/30 sm:p-7"
          : isAdvanced
            ? "plan-card plan-card-advanced group block border-2 border-[#173968] bg-white p-6 shadow-[0_18px_45px_rgba(23,57,104,0.12)] transition hover:bg-[#fbfcfd] focus:outline-none focus:ring-4 focus:ring-[#173968]/20 sm:p-7"
            : "plan-card plan-card-basic group block border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-[#176b68] hover:shadow-[0_18px_45px_rgba(15,23,42,0.12)] focus:outline-none focus:ring-4 focus:ring-[#176b68]/20 sm:p-7"
      }
    >
      {plan.badge ? (
        <p
          className={
            isCounseling
              ? "w-fit bg-[#d3b271] px-3 py-1.5 text-sm font-black text-slate-950"
              : "w-fit bg-[#173968] px-3 py-1.5 text-sm font-black text-white"
          }
        >
          {plan.badge}
        </p>
      ) : null}
      <h3
        className={
          plan.badge
            ? "mt-4 text-3xl font-black text-slate-950"
            : "text-3xl font-black text-slate-950"
        }
      >
        {plan.title}
      </h3>
      {plan.subtitle ? (
        <p className="mt-2 break-keep text-sm font-black leading-6 text-slate-500">
          {plan.subtitle}
        </p>
      ) : null}
      <p className="mt-3 break-keep text-base font-black leading-7 text-[#176b68]">
        {plan.recommend}
      </p>
      <p
        className={
          isCounseling
            ? "mt-4 text-[44px] font-black tracking-tight leading-none text-[#5f4514] sm:text-5xl"
            : isAdvanced
              ? "mt-4 text-[44px] font-black tracking-tight leading-none text-[#173968] sm:text-5xl"
              : "mt-4 text-[44px] font-black tracking-tight leading-none text-slate-950 sm:text-5xl"
        }
      >
        {price}
      </p>
      <p className="mt-5 max-w-xl break-keep text-base leading-8 text-slate-700 sm:text-[17px]">
        {plan.description}
      </p>
      <p className="mt-6 text-lg font-black text-slate-950">
        {isCounseling
          ? "심화이수과정보다 추가되는 항목"
          : isAdvanced
            ? "기본 수료과정보다 추가되는 항목"
            : "제공 항목"}
      </p>
      <ul className="mt-3 grid gap-2.5 text-[17px] leading-8 text-slate-700">
        {plan.items.map((item) => (
          <li
            key={item}
            className={
              isCounseling &&
              (item.includes("심리상담 의견서") || item.includes("기관 탄원서"))
                ? "font-black text-[#b91c1c]"
                : item.startsWith("+")
                  ? "font-bold text-[#173968]"
                  : "font-semibold text-slate-800"
            }
          >
            {item}
          </li>
        ))}
      </ul>
      <p className="mt-5 break-keep rounded-xl bg-slate-50 p-4 text-sm font-semibold leading-6 text-slate-600">
        {isCounseling
          ? "상담문서는 실제 상담 완료 및 담당자의 내용 검토 후 발급됩니다."
          : isAdvanced
            ? "교육과 각 이수증은 서로 구분되며, 이수자료를 즉시 확인·출력하거나 PDF로 저장할 수 있습니다."
            : "교육 수료증 등 양형자료를 즉시 확인·출력하거나 PDF로 저장할 수 있으며, 계획서와 서약서는 본인이 작성하는 교육자료입니다."}
      </p>
      {isCounseling ? (
        <p className="mt-5 break-keep border border-[#d3b271] bg-[#fffaf0] p-4 text-sm font-black leading-6 text-[#5f4514]">
          {COUNSELING_PRODUCT_HIGHLIGHT}
        </p>
      ) : null}
      <span
        className={
          isCounseling
            ? "mt-6 inline-flex min-h-12 w-full items-center justify-center bg-[#5f4514] px-5 text-base font-black text-white transition group-hover:bg-[#10213f] sm:w-auto"
            : isAdvanced
              ? "mt-6 inline-flex min-h-12 w-full items-center justify-center bg-[#173968] px-5 text-base font-black text-white transition group-hover:bg-[#10213f] sm:w-auto"
              : "mt-6 inline-flex min-h-12 w-full items-center justify-center border border-slate-400 px-5 text-base font-black text-slate-950 transition group-hover:border-[#173968] group-hover:bg-[#173968] group-hover:text-white sm:w-auto"
        }
      >
        {plan.cta}
      </span>
    </Link>
  );
}

const mobileWritingTopics = [
  [
    "나의 위험상황",
    "언제, 누구와, 어떤 감정에서 같은 문제가 반복될 수 있는지 정리합니다.",
  ],
  [
    "같은 행동을 멈추는 방법",
    "혼자 판단하지 않고 피할 방법, 도움을 요청할 사람, 당장 할 행동을 정합니다.",
  ],
  [
    "앞으로 지킬 생활약속",
    "수료 후에도 확인할 수 있도록 짧고 구체적인 문장으로 남깁니다.",
  ],
] as const;

const mobileSteps = [
  ["회원가입", "/signup/"],
  ["내 사건 유형 확인", "#mobile-course-grid"],
  ["필요한 교육 수준 선택", "#mobile-plan-comparison"],
  ["양형자료 즉시 출력·PDF 저장", "#mobile-documents"],
] as const;

function MobileSectionTitle({
  title,
  body,
  eyebrow,
}: {
  title: string;
  body?: string;
  eyebrow?: string;
}) {
  return (
    <div className="mobile-section-heading min-w-0">
      {eyebrow ? (
        <p className="mb-2 text-[12px] font-black uppercase tracking-[0.14em] text-[#1F4AA8]">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="break-keep text-[24px] font-black leading-tight text-slate-950">
        {title}
      </h2>
      {body ? (
        <p className="mt-2 break-keep text-[15px] font-semibold leading-6 text-slate-600">
          {body}
        </p>
      ) : null}
    </div>
  );
}

function HeroKeyPoints({ mobile = false }: { mobile?: boolean }) {
  const items = [
    <>
      <strong className="hero-point-red">사건유형에 맞춘</strong>
      <span> 재범방지교육</span>
    </>,
    <>
      <strong className="hero-point-blue">개인의 상황과 위험요인</strong>
      <span>을 반영한 학습</span>
    </>,
    <>
      <strong className="hero-point-issue">단순 서류발급을 넘어</strong>
      <span>, </span>
      <strong className="hero-point-effort">재범방지 노력과 실천계획</strong>
      <span>을 담은 </span>
      <strong className="hero-point-quality">고품질 양형자료 제공</strong>
    </>,
    <>
      <strong className="hero-point-red">심리상담 종합과정 운영</strong>
      <span>을 통해 개인상황과 재범방지 노력을 </span>
      <strong className="hero-point-blue">
        세심하게 반영한 개별 맞춤형 상담의견서·기관탄원서 제공
      </strong>
    </>,
    <>
      <span>온라인 즉시 수강 · </span>
      <strong className="hero-point-blue">
        수료증 등 양형자료 즉시 출력·PDF 저장
      </strong>
    </>,
  ];

  return (
    <ul
      className={
        mobile
          ? "mobile-hero-points mt-6 grid gap-4"
          : "desktop-hero-points mt-7 grid max-w-3xl gap-4"
      }
    >
      {items.map((content, index) => (
        <li
          key={index}
          className={
            mobile
              ? "flex min-w-0 items-start gap-3 text-[15px] font-semibold leading-[1.55] text-[#1F2937]"
              : "flex min-w-0 items-start gap-3 text-[17px] font-semibold leading-7 text-[#1F2937]"
          }
        >
          <span
            className={
              mobile
                ? "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E8F0FC]"
                : "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8F0FC]"
            }
          >
            <CheckIcon className="text-[#1F4AA8]" />
          </span>
          <span className="min-w-0 break-keep">{content}</span>
        </li>
      ))}
    </ul>
  );
}

const advancedPlanItems = [
  "기본 수료자료 포함",
  "인지행동기반 재범방지교육 및 이수증",
  "준법의식교육 및 수료증",
  "반성문 자기점검 및 작성 참고자료",
  "교육소감문",
  "교육이수 상세내역서",
] as const;

const basicPlanItems = [
  "수료증",
  "재발방지계획서",
  "실천계획서",
  "서약서",
] as const;

const counselingPlanItems = COUNSELING_PRODUCT_INCLUDES;

type MobilePlanOption = {
  title: string;
  badge: string;
  subtitle?: string;
  price: string;
  description: string;
  sectionTitle: string;
  items: readonly string[];
  cta: string;
  variant: "advanced" | "basic" | "counseling";
};

function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={"h-4 w-4 shrink-0 " + className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m4.5 10.4 3.4 3.2 7.6-8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MobileCheckList({
  items,
  accent = "text-[#1F4AA8]",
}: {
  items: readonly string[];
  accent?: string;
}) {
  return (
    <ul className="grid gap-2.5">
      {items.map((item) => (
        <li
          key={item}
          className="flex items-start gap-2.5 text-[15px] font-semibold leading-6 text-slate-700"
        >
          <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF]">
            <CheckIcon className={accent} />
          </span>
          <span className="break-keep">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function MobileRecommendedPlan({ advancedPrice }: { advancedPrice: string }) {
  return (
    <section className="mobile-section mobile-section-muted bg-[#F7F9FC] px-5 py-12">
      <div className="mx-auto max-w-[430px]">
        <MobileSectionTitle
          eyebrow="Recommended"
          title="많이 찾는 대표 과정"
          body="자료 구성을 더 충실하게 준비하고 싶다면 심화이수과정을 먼저 확인해보세요."
        />
        <Link
          href="/courses"
          className="mobile-plan-card mobile-plan-card-featured mt-6 block rounded-[22px] border border-[#BFD0EA] bg-white p-6 shadow-[0_18px_50px_rgba(31,74,168,0.12)] transition active:scale-[0.99]"
        >
          <div>
            <div className="min-w-0">
              <p className="w-fit rounded-full bg-[#EAF1FB] px-3 py-1.5 text-xs font-black text-[#1F4AA8]">
                추천 과정
              </p>
              <h3 className="mt-4 text-[24px] font-black leading-tight text-slate-950">
                심화이수과정
              </h3>
              <p className="mt-2 break-keep text-[15px] font-semibold leading-6 text-slate-600">
                기본보다 더 충실한 교육 이수자료를 준비하고 싶은 경우
              </p>
            </div>
          </div>
          <p className="mobile-plan-price mt-5 text-[28px] font-black leading-none tracking-tight text-[#17366B]">
            {advancedPrice}
          </p>
          <div className="mt-5 border-t border-slate-100 pt-5">
            <MobileCheckList items={advancedPlanItems} />
          </div>
          <p className="mt-5 break-keep text-sm font-bold leading-6 text-slate-500">
            기본과정보다 더 충실한 자료 구성이 필요한 경우 추천
          </p>
          <span className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-[#1F4AA8] px-4 text-base font-black text-white">
            심화과정 선택하기
          </span>
        </Link>
      </div>
    </section>
  );
}

function MobilePlanCard({ plan }: { plan: MobilePlanOption }) {
  const isAdvanced = plan.variant === "advanced";
  const isCounseling = plan.variant === "counseling";
  const accent = isCounseling ? "text-[#8A641F]" : "text-[#1F4AA8]";
  return (
    <Link
      href="/courses"
      className={
        isAdvanced
          ? "mobile-plan-card block rounded-[22px] border border-[#BFD0EA] bg-white p-6 shadow-[0_18px_46px_rgba(31,74,168,0.12)] transition active:scale-[0.99]"
          : isCounseling
            ? "mobile-plan-card block rounded-[22px] border border-[#E4D2AD] bg-white p-6 shadow-[0_14px_36px_rgba(138,100,31,0.08)] transition active:scale-[0.99]"
            : "mobile-plan-card block rounded-[22px] border border-slate-200 bg-white p-6 shadow-[0_12px_32px_rgba(15,23,42,0.06)] transition active:scale-[0.99]"
      }
    >
      <div>
        <div className="min-w-0">
          <p
            className={
              isAdvanced
                ? "w-fit rounded-full bg-[#EAF1FB] px-3 py-1.5 text-xs font-black text-[#1F4AA8]"
                : isCounseling
                  ? "w-fit rounded-full bg-[#FFF7E5] px-3 py-1.5 text-xs font-black text-[#8A641F]"
                  : "w-fit rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-600"
            }
          >
            {plan.badge}
          </p>
          <h3 className="mt-4 text-[22px] font-black leading-tight text-slate-950">
            {plan.title}
          </h3>
          {plan.subtitle ? (
            <p className="mt-1.5 break-keep text-[14px] font-black leading-5 text-[#8A641F]">
              {plan.subtitle}
            </p>
          ) : null}
          <p className="mt-2 break-keep text-[15px] font-semibold leading-6 text-slate-600">
            {plan.description}
          </p>
        </div>
      </div>
      <p
        className={
          isCounseling
            ? "mobile-plan-price mt-5 text-[28px] font-black leading-none tracking-tight text-[#8A641F]"
            : isAdvanced
              ? "mobile-plan-price mt-5 text-[28px] font-black leading-none tracking-tight text-[#17366B]"
              : "mobile-plan-price mt-5 text-[28px] font-black leading-none tracking-tight text-slate-950"
        }
      >
        {plan.price}
      </p>
      <div className="mt-5 border-t border-slate-100 pt-5">
        <p className="mb-3 text-sm font-black text-slate-950">
          {plan.sectionTitle}
        </p>
        <MobileCheckList items={plan.items} accent={accent} />
      </div>
      <p className="mt-5 break-keep rounded-xl bg-slate-50 p-4 text-[13px] font-semibold leading-6 text-slate-600">
        {isCounseling
          ? "상담문서는 실제 상담 완료 및 담당자의 내용 검토 후 발급됩니다."
          : isAdvanced
            ? "교육과 각 이수증은 서로 구분되며, 이수자료를 즉시 확인·출력하거나 PDF로 저장할 수 있습니다."
            : "수료증 등 양형자료를 즉시 확인·출력하거나 PDF로 저장할 수 있으며, 계획서와 서약서는 본인이 작성하는 교육자료입니다."}
      </p>
      {isCounseling ? (
        <p className="mt-5 break-keep rounded-xl border border-[#E4D2AD] bg-[#FFF9EC] p-4 text-sm font-black leading-6 text-[#8A641F]">
          {COUNSELING_PRODUCT_HIGHLIGHT}
        </p>
      ) : null}
      <span
        className={
          isAdvanced
            ? "mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-[#1F4AA8] px-4 text-base font-black text-white"
            : isCounseling
              ? "mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-[#7A5A24] px-4 text-base font-black text-white"
              : "mt-5 flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-base font-black text-slate-950"
        }
      >
        {plan.cta}
      </span>
    </Link>
  );
}

function MobileHomePage({
  listedCourses,
  basicPrice,
  advancedPrice,
  counselingPrice,
}: {
  listedCourses: CourseCategory[];
  basicPrice: string;
  advancedPrice: string;
  counselingPrice: string;
}) {
  const mobilePlanOptions: MobilePlanOption[] = [
    {
      title: "기본 수료과정",
      badge: "기본 수료과정",
      price: basicPrice,
      description: "재범방지교육 이수와 기본 양형자료를 준비하는 과정",
      sectionTitle: "포함 구성",
      items: [
        "온라인 재범방지교육",
        "교육 수료증",
        "재발방지계획서",
        "실천계획서",
        "재범방지서약서",
      ],
      cta: "기본 수료과정 선택하기",
      variant: "basic",
    },
    {
      title: "심화이수과정",
      badge: "기본 수료과정 전체 포함",
      price: advancedPrice,
      description:
        "기본 수료과정 전체를 포함하고, 인지행동·준법의식 교육과 이수자료를 추가로 제공하는 과정",
      sectionTitle: "기본 수료과정보다 추가되는 구성",
      items: [
        "기본 수료과정 전체",
        "인지행동기반 재발방지교육",
        "인지행동기반 재발방지교육 이수증",
        "준법의식교육",
        "준법의식교육 수료증",
        "반성문 참고자료",
        "교육소감문",
        "이수 상세내역서",
      ],
      cta: "심화이수과정 선택하기",
      variant: "advanced",
    },
    {
      title: "심리상담 종합과정",
      badge: "심화이수과정 전체 포함",
      price: counselingPrice,
      description:
        "심화이수과정 전체를 포함하고, 개별 심리상담과 맞춤형 상담문서 작성·발급을 추가한 과정",
      sectionTitle: "추가 서비스",
      items: [
        "심화이수과정 전체",
        "사건유형별 재범방지 실천·성찰 일일기록지",
        "서면 또는 유선 심리상담 중 한 가지 방식",
        "개별 맞춤형 상담의견서 발급",
        "기관탄원서 발급",
      ],
      cta: "심리상담 종합과정 선택하기",
      variant: "counseling",
    },
  ];

  return (
    <div className="home-reskin home-reskin-mobile keep-korean scroll-smooth bg-white text-slate-950 md:hidden">
      {false && (
        <section
          className="mobile-hero-section !hidden relative isolate overflow-hidden bg-white px-5 pb-10 pt-8"
          aria-hidden="true"
        >
          <div className="mobile-hero-shell relative z-[1] mx-auto max-w-[430px]">
            <div className="mobile-hero-message relative isolate">
              <img
                src="/images/thumbs/resetedu-logo-watermark-640.webp"
                alt=""
                aria-hidden="true"
                className="mobile-hero-logo-watermark pointer-events-none absolute left-1/2 top-1/2 z-0 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 object-contain opacity-[0.07]"
              />
              <div className="relative z-[1]">
                <p className="text-[13px] font-black leading-5 text-[#1F4AA8]">
                  온라인 재범방지교육 전문기관
                </p>
                <div className="mobile-hero-title-wrap relative mt-4 overflow-hidden">
                  <div className="mobile-hero-title relative z-[1] text-[30px] font-extrabold leading-[1.2] tracking-normal text-slate-950 min-[390px]:text-[31px]">
                    <span className="block break-keep text-[#173968]">
                      수료증만으로는 부족합니다.
                    </span>
                    <span className="mt-2 block break-keep text-slate-950">
                      내 사건과{" "}
                      <strong className="text-[#1F4AA8]">변화의 노력</strong>이
                      보여야 합니다.
                    </span>
                  </div>
                </div>
                <p className="mobile-hero-description mt-5 break-keep text-[16px] font-medium leading-[1.7] text-[#475569]">
                  <span className="block">
                    <strong>사건유형</strong>, <strong>개인상황</strong>,{" "}
                    <strong>재범방지를 위한 노력</strong>까지
                  </span>
                  <span className="block font-semibold text-[#334155]">
                    양형자료에 충실하게 담아 준비합니다.
                  </span>
                </p>
                <HeroKeyPoints mobile />
              </div>
            </div>
            <a
              href="#mobile-course-grid"
              className="mobile-hero-cta mt-9 flex min-h-[58px] w-full items-center justify-center rounded-2xl bg-[#1F4AA8] px-6 text-[17px] font-extrabold !text-white shadow-[0_12px_28px_rgba(31,74,168,0.2)] transition active:scale-[0.99]"
            >
              내 상황에 맞는 교육 찾기
            </a>
            <div className="mt-7 border-t border-slate-200 pt-5">
              <p className="text-sm font-black text-slate-950">이용방법</p>
              <ol className="mobile-usage-grid mt-3 grid grid-cols-1 gap-2">
                {mobileSteps.map(([title, href], index) => (
                  <li key={title}>
                    <a
                      href={href}
                      className="mobile-usage-link flex min-h-[52px] w-full items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 transition active:scale-[0.98] active:border-[#1F4AA8]"
                    >
                      <span className="mobile-usage-number flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1F4AA8] text-xs font-black text-white">
                        {index + 1}
                      </span>
                      <span className="mobile-usage-label min-w-0 whitespace-nowrap text-[14px] font-black text-slate-950">
                        {title}
                      </span>
                      <span
                        className="mobile-usage-arrow ml-auto shrink-0 text-base font-black text-[#1F4AA8]"
                        aria-hidden="true"
                      >
                        →
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}

      <MobileHomePlanSelector
        plans={mobilePlanOptions.map((plan) => ({
          title: plan.title,
          price: plan.price,
          items: plan.items,
          variant: plan.variant,
        }))}
      />

      <MobileHomeLowerContent documents={documentSamples} />
      {false && (
        <>
          <section
            id="mobile-documents"
            className="mobile-section scroll-mt-20 bg-white px-5 py-12"
          >
            <div className="mx-auto max-w-[430px]">
              <MobileSectionTitle
                title="과정에 따라 이런 자료를 준비할 수 있습니다"
                body="선택한 교육과정에 따라 수료증과 재발방지계획서, 추가 교육이수증 등 과정별 양형자료를 확인할 수 있습니다."
              />
              {false && (
                <div className="mt-6 grid gap-4">
                  <article className="mobile-document-summary-card rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm font-black text-slate-950">
                      기본 수료과정 제공자료
                    </p>
                    <p className="mt-2 break-keep text-sm font-semibold leading-6 text-slate-600">
                      온라인 교육 이수 후 기본 양형자료를 함께 확인하는
                      구성입니다.
                    </p>
                    <div className="mt-4">
                      <MobileCheckList
                        items={basicDocumentCards.map(([title]) => title)}
                      />
                    </div>
                  </article>
                  <article className="mobile-document-summary-card rounded-[22px] border border-[#BFD0EA] bg-white p-5 shadow-[0_14px_34px_rgba(31,74,168,0.08)]">
                    <p className="text-sm font-black text-[#1F4AA8]">
                      심화이수과정 추가 제공자료
                    </p>
                    <p className="mt-2 break-keep text-sm font-semibold leading-6 text-slate-600">
                      심화이수과정은 기본 수료과정 제공자료를 모두 포함합니다.
                    </p>
                    <div className="mt-4">
                      <MobileCheckList
                        items={advancedDocumentCards.map(([title]) => title)}
                      />
                    </div>
                  </article>
                  <article className="mobile-document-summary-card rounded-[22px] border border-[#E4D2AD] bg-white p-5 shadow-sm">
                    <p className="text-sm font-black text-[#8A641F]">
                      심리상담 종합과정 추가 제공자료
                    </p>
                    <p className="mt-2 break-keep text-sm font-semibold leading-6 text-slate-600">
                      심리상담 종합과정은 심화이수과정의 모든 자료를 포함합니다.
                    </p>
                    <div className="mt-4">
                      <MobileCheckList
                        items={counselingDocumentCards.map(([title]) => title)}
                        accent="text-[#8A641F]"
                      />
                    </div>
                  </article>
                </div>
              )}
              <MobileDocumentCarousel documents={documentSamples} />
              <Link
                href="/certificate"
                className="mx-auto mt-5 flex min-h-11 w-fit items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-black text-slate-950"
              >
                제공자료 자세히 보기
              </Link>
            </div>
          </section>

          <section className="mobile-section mobile-section-muted bg-[#F7F9FC] px-5 py-12">
            <div className="mx-auto max-w-[430px]">
              <MobileSectionTitle title="운영기관 정보" />
              <p className="mt-4 break-keep text-[15px] font-semibold leading-7 text-slate-600">
                리셋 재범방지교육센터는 보듬심리상담센터가 운영하는 민간 온라인
                재범방지교육 서비스입니다. 운영기관과 자격, 상담 가능시간을
                투명하게 안내합니다.
              </p>
              <dl className="mt-6 rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm">
                {operatorInfo.map(([label, value]) => (
                  <div
                    key={label}
                    className="border-b border-slate-100 py-3 last:border-b-0"
                  >
                    <dt className="text-sm font-black text-slate-950">
                      {label}
                    </dt>
                    <dd className="mt-1 break-keep text-sm font-semibold leading-6 text-slate-600">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section className="mobile-section bg-white px-5 py-12">
            <div className="mx-auto max-w-[430px]">
              <MobileSectionTitle title="리셋재범방지교육센터의 특징" />
              <div className="mt-5 space-y-4 break-keep text-[15px] font-semibold leading-7 text-slate-600">
                <p>
                  음주운전·폭력·성범죄·마약·도박·사기·무면허운전 등 사건 유형별
                  재범방지교육을 온라인으로 수강하고, 교육 수료 후 수료증과
                  재발방지계획서·실천계획서 등 양형자료를 준비할 수 있습니다.
                </p>
                <p>
                  단순히 많은 자료를 제공하는 것보다, 교육내용과 재범방지 노력이
                  충실하게 반영될 수 있도록 과정별 교육과 양형자료를 구성합니다.
                </p>
                <p>
                  교육 수료증 및 재발방지계획서 등 양형자료는 교육 참여와 재범방지를 위한
                  노력을 정리하는 자료로 활용할 수 있습니다. 다만 개별
                  사건에서의 제출 및 활용 결과는 사건과 제출기관의 판단에 따라
                  달라질 수 있습니다.
                </p>
              </div>
              <div className="mt-7 grid gap-3">
                {mobileWritingTopics.map(([title, body], index) => (
                  <details
                    key={title}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <summary className="cursor-pointer break-keep text-sm font-black leading-6 text-slate-950">
                      {index + 1}. {title}
                    </summary>
                    <p className="mt-2 break-keep text-sm font-semibold leading-6 text-slate-600">
                      {body}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section className="mobile-section mobile-section-muted bg-[#F7F9FC] px-5 py-12">
            <div className="mx-auto max-w-[430px]">
              <MobileSectionTitle title="FAQ" />
              <div className="mt-6 grid gap-3">
                {processFaqs.map(([question, answer]) => (
                  <details
                    key={question}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <summary className="cursor-pointer break-keep text-base font-black leading-6 text-slate-950">
                      {question}
                    </summary>
                    <p className="mt-3 break-keep text-sm font-semibold leading-7 text-slate-600">
                      {answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <BusinessInquiry />
        </>
      )}

      <div className="mobile-sticky-actions fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-slate-200 bg-white/92 p-2 shadow-[0_12px_34px_rgba(15,23,42,0.16)] backdrop-blur-xl">
        <div className="mx-auto grid max-w-md grid-cols-[1.25fr_0.75fr] gap-2">
          <CourseRecommendation
            triggerLabel="AI 원스톱 맞춤 강의 진단"
            className="flex min-h-11 w-full items-center justify-center whitespace-nowrap rounded-xl border-0 bg-[#1F4AA8] px-2 text-[14px] font-black tracking-[-0.02em] !text-white"
          />
          <a
            href={siteInfo.supportPhoneHref}
            data-ga-event="customer_center_click"
            data-ga-location="mobile_sticky"
            className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[14px] font-black text-slate-800"
            aria-label="전화 문의하기"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-none stroke-current text-[#1F4AA8]"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.08 4.18 2 2 0 0 1 4.06 2h3a2 2 0 0 1 2 1.72c.12.9.32 1.77.59 2.61a2 2 0 0 1-.45 2.11L8.09 9.55a16 16 0 0 0 6.36 6.36l1.11-1.11a2 2 0 0 1 2.11-.45c.84.27 1.71.47 2.61.59A2 2 0 0 1 22 16.92Z" />
            </svg>
            문의하기
          </a>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  // Main page course icons follow the shared order in lib/course/home-course-order.ts.
  const listedCourses = [...platformCourseCategories].sort((a, b) => homeCourseRank(a.id) - homeCourseRank(b.id));
  const duiCourse =
    listedCourses.find((course) => course.id === "dui") || listedCourses[0];
  const { basic, advanced } = getMainProductPair(duiCourse);
  const basicPrice = formatApplicationKrw(basic?.price || 49000);
  const advancedPrice = formatApplicationKrw(advanced?.price || 99000);
  const counselingPrice = formatApplicationKrw(
    APPLICATION_PRICES.COUNSELING_COMPREHENSIVE,
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <IntentBanner defaultCategoryId="dui" />
      <HomePremiumIntro basicPrice={basicPrice} courseCount={listedCourses.length}>
        <MobileCourseGrid
          courses={listedCourses.map(({ id, slug, shortTitle, title }) => ({
            id,
            slug,
            shortTitle,
            title,
          }))}
        />
      </HomePremiumIntro>
      <main className="min-w-0">
      <MobileHomePage
        listedCourses={listedCourses}
        basicPrice={basicPrice}
        advancedPrice={advancedPrice}
        counselingPrice={counselingPrice}
      />
      <div className="home-reskin home-reskin-desktop hidden keep-korean bg-[#f7f4ee] text-slate-950 md:block">
        {false && (
          <section
            className="home-hero-desktop !hidden bg-[#f6f8fb] px-4 py-10 sm:px-5 md:py-12 lg:px-6 lg:py-14"
            aria-hidden="true"
          >
            <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.72fr)] lg:items-stretch">
              <div className="home-hero-copy flex min-w-0 flex-col justify-center">
                <p className="text-base font-black text-[#173968]">
                  온라인 재범방지교육 전문기관
                </p>
                <div className="mt-4 max-w-4xl text-5xl font-extrabold leading-[1.14] tracking-normal text-slate-950 lg:text-[60px]">
                  <span className="block break-keep text-[#173968]">
                    수료증만으로는 부족합니다.
                  </span>
                  <span className="mt-2 block break-keep">
                    내 사건과{" "}
                    <strong className="text-[#1F4AA8]">변화의 노력</strong>이
                    보여야 합니다.
                  </span>
                </div>
                <p className="mt-6 max-w-3xl break-keep text-xl font-medium leading-9 text-[#475569]">
                  <strong className="text-[#173968]">사건유형</strong>,{" "}
                  <strong className="text-[#173968]">개인상황</strong>,{" "}
                  <strong className="text-[#173968]">
                    재범방지를 위한 노력
                  </strong>
                  까지
                  <br />
                  양형자료에 충실하게 담아 준비합니다.
                </p>
                <HeroKeyPoints />
                <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <CourseRecommendation
                    triggerLabel="나에게 맞는 강의 찾기"
                    className="inline-flex min-h-14 items-center justify-center rounded-xl border-0 bg-[#173968] px-7 text-[17px] font-extrabold !text-white shadow-[0_14px_30px_rgba(23,57,104,0.18)] transition hover:-translate-y-0.5 hover:bg-[#10213f]"
                  />
                  <a
                    href="#plan-comparison"
                    className="inline-flex min-h-14 items-center justify-center rounded-xl border border-slate-300 bg-white px-7 text-base font-black text-slate-800 transition hover:border-[#173968] hover:text-[#173968]"
                  >
                    과정별 구성 비교하기
                  </a>
                </div>
              </div>
              <aside className="home-usage-panel relative flex h-full flex-col justify-center overflow-hidden border border-slate-200 bg-[#f6f8fb] p-6 shadow-[0_18px_45px_rgba(15,23,42,0.08)] lg:p-7">
                <img
                  src="/images/thumbs/resetedu-logo-watermark-640.webp"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 select-none object-contain opacity-[0.08] lg:h-[32rem] lg:w-[32rem]"
                />
                <p className="relative z-10 w-fit border-l-4 border-[#173968] bg-[#eef4fb] px-3 py-2 text-sm font-black leading-6 text-[#173968]">
                  이용방법
                </p>
                <ol className="relative z-10 mt-5 grid gap-3">
                  <li>
                    <a
                      href="/signup/"
                      className="grid min-h-[78px] grid-cols-[4rem_1fr] items-center gap-4 border-2 border-[#173968] bg-white px-4 py-3 shadow-sm transition hover:bg-[#f8fafc] focus:outline-none focus:ring-4 focus:ring-[#173968]/20"
                    >
                      <span className="flex h-12 w-12 items-center justify-center bg-[#173968] text-xl font-black leading-none text-white">
                        1
                      </span>
                      <p className="home-usage-step-title break-keep !text-[16px] !font-black !leading-6 text-slate-950">
                        회원가입
                      </p>
                    </a>
                  </li>
                  <li>
                    <a
                      href="#courses"
                      className="grid min-h-[78px] grid-cols-[4rem_1fr] items-center gap-4 border-2 border-[#173968] bg-[#f8fafc] px-4 py-3 shadow-sm transition hover:bg-white focus:outline-none focus:ring-4 focus:ring-[#173968]/20"
                    >
                      <span className="flex h-12 w-12 items-center justify-center bg-[#173968] text-xl font-black leading-none text-white">
                        2
                      </span>
                      <p className="home-usage-step-title break-keep !text-[16px] !font-black !leading-6 text-slate-950">
                        내 사건 유형 확인
                      </p>
                    </a>
                  </li>
                  <li>
                    <a
                      href="/courses/"
                      className="grid min-h-[78px] grid-cols-[4rem_1fr] items-center gap-4 border-2 border-[#173968] bg-white px-4 py-3 shadow-sm transition hover:bg-[#f8fafc] focus:outline-none focus:ring-4 focus:ring-[#173968]/20"
                    >
                      <span className="flex h-12 w-12 items-center justify-center bg-[#173968] text-xl font-black leading-none text-white">
                        3
                      </span>
                      <p className="home-usage-step-title break-keep !text-[16px] !font-black !leading-6 text-slate-950">
                        필요한 교육 수준 선택
                      </p>
                    </a>
                  </li>
                  <li className="grid min-h-[78px] grid-cols-[4rem_1fr] items-center gap-4 border-2 border-[#d3b271] bg-[#fffaf0] px-4 py-3 shadow-sm">
                    <span className="flex h-12 w-12 items-center justify-center bg-[#5f4514] text-xl font-black leading-none text-white">
                      4
                    </span>
                    <p className="home-usage-step-title break-keep !text-[16px] !font-black !leading-6 text-slate-950">
                      수료증 등 양형자료 즉시 출력 및 PDF 저장
                    </p>
                  </li>
                </ol>
              </aside>
            </div>
          </section>
        )}

        <section
          id="courses"
          className="hidden bg-[#f7f4ee] px-4 py-14 sm:px-6 md:block md:py-20 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <SectionTitle
                title="사건유형별 온라인 재범방지교육"
                body={`${listedCourses.length}개 사건유형별로 체계적인 전문 재범방지교육 강의를 갖추고 있습니다. 과정마다 재발방지 실천계획을 함께 세우고, 모든 강의를 수강하면 교육 수료증이 바로 발급됩니다. 심화이수과정은 이수증과 교육이수 상세내역서를 더합니다.`}
                className="max-w-2xl"
              />
              <Link
                href="/courses"
                className="inline-flex min-h-12 w-full items-center justify-center border border-slate-400 bg-white px-5 text-base font-black text-slate-950 transition hover:border-[#173968] hover:bg-[#173968] hover:!text-white sm:w-auto"
              >
                전체 과정 보기
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-3 lg:grid-cols-5">
              {listedCourses.map((course) => {
                const guide = publicCourseGuide[course.id];
                const iconLabel = homeCourseIconLabel(course);
                const visual = courseVisuals[course.id] || {
                  label: "교육 과정",
                  imageSrc: "/images/resetedu-logo-mark.png",
                };
                return (
                  <CourseGuideLink
                    key={course.slug}
                    href={"/courses/" + course.slug}
                    tooltip={guide?.tooltip}
                    className="group flex min-h-[118px] flex-col items-center justify-center rounded-2xl border border-slate-300 bg-white px-3 py-4 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[#173968] hover:shadow-md focus:outline-none focus:ring-4 focus:ring-[#173968]/20"
                  >
                    <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-[#eef4fb]">
                      <img
                        src={courseIconSrc(visual.imageSrc)}
                        alt=""
                        aria-hidden="true"
                        className={getCourseImageClass(visual.imageSrc)}
                      />
                    </span>
                    <span className="mt-3 flex flex-col items-center break-keep">
                      <span className="text-[15px] font-black leading-5 text-[#16243A]">{iconLabel.name}</span>
                      {iconLabel.kind ? (
                        <>
                          {" "}
                          <span className="mt-0.5 text-[13px] font-bold leading-[18px] text-[#475569]">{iconLabel.kind}</span>
                        </>
                      ) : null}
                    </span>
                  </CourseGuideLink>
                );
              })}
            </div>
            <div className="mt-5 grid gap-3 lg:grid-cols-2">
              <Link
                href="/prison-education"
                className="group flex min-h-[82px] items-center gap-4 rounded-2xl border border-slate-300 bg-white px-5 py-4 shadow-sm transition hover:border-[#173968] hover:shadow-md"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                  <img
                    src="/images/thumbs/prison-education-icon-144.png"
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-contain p-1"
                  />
                </span>
                <span className="min-w-0">
                  <strong className="block text-base font-black text-[#16243A]">
                    수용자 재범방지교육
                  </strong>
                  <small className="mt-1 block text-sm font-semibold text-slate-500">
                    자료 기반 비대면 학습
                  </small>
                </span>
                <span
                  className="ml-auto text-xl font-black text-[#173968]"
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
              <Link
                href="/family-education"
                className="group flex min-h-[82px] items-center gap-4 rounded-2xl border border-[#bfd0ea] bg-white px-5 py-4 shadow-sm transition hover:border-[#173968] hover:shadow-md"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#eef4fb]">
                  <img
                    src="/images/family-education-icon.svg"
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="min-w-0">
                  <strong className="block text-base font-black text-[#16243A]">
                    가족참여형 재범방지교육
                  </strong>
                  <small className="mt-1 block text-sm font-semibold text-slate-500">
                    가족의 이해를 재범방지 실천으로
                  </small>
                </span>
                <span
                  className="ml-auto text-xl font-black text-[#173968]"
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
            </div>
            {false && (
              <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {listedCourses.map((course) => (
                  <CourseCard
                    key={course.slug}
                    course={course}
                    basicPrice={basicPrice}
                    advancedPrice={advancedPrice}
                    counselingPrice={counselingPrice}
                  />
                ))}
                <article className="group flex h-full flex-col border border-slate-300 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#173968] hover:shadow-[0_18px_38px_rgba(15,23,42,0.12)] sm:p-6">
                  <div className="flex items-start gap-4">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 sm:h-[72px] sm:w-[72px]">
                      <img
                        src="/images/thumbs/prison-education-icon-144.png"
                        alt="수용자 재범방지교육 아이콘"
                        className="h-full w-full object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-500">
                        자료 기반 비대면 학습
                      </p>
                      <h3 className="mt-1 break-keep text-[22px] font-black leading-snug text-slate-950">
                        수용자 재범방지교육
                      </h3>
                    </div>
                  </div>
                  <p className="mt-4 min-h-[88px] break-keep text-base leading-8 text-slate-700 sm:text-[17px]">
                    수감 중에도 교육자료를 직접 학습하고 학습서류를 작성해
                    이수할 수 있는 비대면 재범방지교육 과정입니다.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 text-sm font-black text-slate-700">
                    <span className="bg-slate-100 px-3 py-1.5">교육 키트</span>
                    <span className="bg-slate-100 px-3 py-1.5">
                      자기주도 학습
                    </span>
                    <span className="bg-[#eef4fb] px-3 py-1.5 text-[#173968]">
                      교육이수 증빙자료
                    </span>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 border-y border-slate-200 py-4">
                    {prisonEducationProducts.map((product) => (
                      <div key={product.id}>
                        <p className="text-sm font-black text-slate-500">{product.planId === "basic" ? "기본과정" : "심화솔루션과정"}</p>
                        <p className="mt-1 text-lg font-black text-slate-950">{formatApplicationKrw(product.price)}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-auto pt-5">
                    <Link
                      href="/prison-education"
                      className="inline-flex min-h-12 w-full items-center justify-between border border-slate-400 bg-white px-4 text-base font-black text-slate-950 transition group-hover:border-[#173968] group-hover:bg-[#173968] group-hover:!text-white"
                    >
                      <span>자세히 보기</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
                <article className="group flex h-full flex-col border-2 border-[#bfd0ea] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#173968] hover:shadow-[0_18px_38px_rgba(15,23,42,0.12)] sm:p-6">
                  <div className="flex items-start gap-4">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#bfd0ea] bg-[#eef4fb] sm:h-[72px] sm:w-[72px]">
                      <img
                        src="/images/family-education-icon.svg"
                        alt="가족참여형 재범방지교육 아이콘"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#2457C5]">
                        가족의 이해를 재범방지 실천으로
                      </p>
                      <h3 className="mt-1 break-keep text-[22px] font-black leading-snug text-slate-950">
                        가족참여형 재범방지교육
                      </h3>
                    </div>
                  </div>
                  <p className="mt-4 break-keep text-base leading-8 text-slate-700 sm:text-[17px]">
                    가족이 재범 위험요인을 이해하고, 일상에서 실천할 수 있는
                    재범방지 대응·지원방법을 배우는 교육입니다. 교육 후 가족
                    명의 수료증과 가족 실천계획을 통해 가족의 재범방지 노력을 양형
                    참고자료로 준비할 수 있습니다.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 text-sm font-black text-slate-700">
                    <span className="bg-slate-100 px-3 py-1.5">
                      가족교육 수료증
                    </span>
                    <span className="bg-slate-100 px-3 py-1.5">
                      가족 실천계획서
                    </span>
                    <span className="bg-[#eef4fb] px-3 py-1.5 text-[#173968]">
                      탄원서 작성 참고자료
                    </span>
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-2 border-y border-slate-200 py-4">
                    <div>
                      <p className="text-xs font-black text-slate-500">
                        기본형
                      </p>
                      <p className="mt-1 text-base font-black">39,000원</p>
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-500">
                        실천형
                      </p>
                      <p className="mt-1 text-base font-black text-[#173968]">
                        55,000원
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-500">
                        가족참여 종합
                      </p>
                      <p className="mt-1 text-base font-black text-[#5f4514]">
                        299,000원
                      </p>
                    </div>
                  </div>
                  <div className="mt-auto pt-5">
                    <Link
                      href="/family-education"
                      className="inline-flex min-h-12 w-full items-center justify-between border border-[#173968] bg-white px-4 text-base font-black !text-black transition hover:bg-[#173968] hover:!text-white"
                    >
                      <span>가족교육 자세히 보기</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
              </div>
            )}
          </div>
        </section>

        <DesktopHomeExperience
          prices={{
            basic: basicPrice,
            advanced: advancedPrice,
            counseling: counselingPrice,
          }}
          documents={documentSamples}
        />
        {false && (
          <>
            <section
              id="plan-comparison"
              className="scroll-mt-24 bg-[#f7f4ee] px-4 py-14 sm:px-6 md:py-20 lg:px-8"
            >
              <div className="mx-auto max-w-7xl">
                <SectionTitle
                  title="필요한 교육과정을 선택하세요"
                  body="기본 교육부터 심화이수, 전문상담까지 필요한 서비스 범위에 따라 선택할 수 있습니다."
                  className="max-w-3xl"
                />
                <div className="mt-8 grid gap-5 lg:grid-cols-3">
                  {planChoiceCards.map((plan) => (
                    <PlanChoiceCard key={plan.title} plan={plan} />
                  ))}
                </div>
              </div>
            </section>

            <section
              id="documents"
              className="bg-white px-4 py-14 sm:px-6 md:py-20 lg:px-8"
            >
              <div className="mx-auto max-w-7xl">
                <SectionTitle
                  title="과정에 따라 이런 자료를 준비할 수 있습니다"
                  body="선택한 교육과정에 따라 수료증과 재발방지계획서, 추가 교육이수증 등 과정별 양형자료를 확인할 수 있습니다."
                  className="max-w-3xl"
                />
                <div className="mt-8 grid gap-5 lg:grid-cols-3">
                  <aside className="border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="w-fit bg-slate-950 px-3 py-1.5 text-sm font-black text-white">
                      기본 수료과정 제공자료
                    </p>
                    <p className="mt-4 break-keep text-base font-black leading-7 text-slate-700">
                      온라인 교육 이수 후 기본 양형자료를 함께 확인하는
                      구성입니다.
                    </p>
                    <div className="mt-4 grid gap-3">
                      {basicDocumentCards.map(([title, body]) => (
                        <article
                          key={title}
                          className="border border-slate-200 bg-[#f8fafc] p-4"
                        >
                          <p className="text-xl font-black text-[#173968]">
                            {title}
                          </p>
                          <p className="mt-2 break-keep text-base leading-7 text-slate-700">
                            {body}
                          </p>
                        </article>
                      ))}
                    </div>
                  </aside>
                  <aside className="border-2 border-[#173968] bg-white p-5 shadow-[0_18px_45px_rgba(23,57,104,0.10)]">
                    <p className="w-fit bg-[#173968] px-3 py-1.5 text-sm font-black text-white">
                      심화이수과정 추가 제공자료
                    </p>
                    <p className="mt-4 break-keep text-base font-black leading-7 text-[#173968]">
                      심화이수과정은 기본 수료과정 제공자료를 모두 포함합니다.
                    </p>
                    <div className="mt-4 grid gap-3">
                      {advancedDocumentCards.map(([title, body]) => (
                        <article
                          key={title}
                          className="border border-slate-200 bg-white p-4"
                        >
                          <p className="text-xl font-black text-[#173968]">
                            {title}
                          </p>
                          <p className="mt-2 break-keep text-base leading-7 text-slate-700">
                            {body}
                          </p>
                        </article>
                      ))}
                    </div>
                  </aside>
                  <aside className="border-2 border-[#d3b271] bg-white p-5 shadow-[0_18px_45px_rgba(211,178,113,0.14)]">
                    <p className="w-fit bg-[#d3b271] px-3 py-1.5 text-sm font-black text-slate-950">
                      심리상담 종합과정 추가 제공자료
                    </p>
                    <p className="mt-4 break-keep text-base font-black leading-7 text-[#5f4514]">
                      심리상담 종합과정은 심화이수과정의 모든 자료를 포함합니다.
                    </p>
                    <div className="mt-4 grid gap-3">
                      {counselingDocumentCards.map(([title, body]) => (
                        <article
                          key={title}
                          className="border border-[#d3b271]/60 bg-[#fffaf0] p-4"
                        >
                          <p className="text-xl font-black text-[#b91c1c]">
                            {title}
                          </p>
                          <p className="mt-2 break-keep text-base font-semibold leading-7 text-slate-700">
                            {body}
                          </p>
                        </article>
                      ))}
                    </div>
                    <div className="mt-4 rounded-xl border border-[#d3b271] bg-[#fffaf0] p-4">
                      <p className="break-keep text-base font-black leading-7 text-[#5f4514]">
                        심화이수과정의 모든 자료를 포함하고, 서면 또는 유선 중
                        본인이 원하는 방식의 심리상담으로 개인의 상황과 변화
                        과정을 구체적으로 정리해드립니다.
                      </p>
                      <p className="mt-3 text-sm font-black text-slate-950">
                        상담 진행 안내
                      </p>
                      <p className="mt-2 break-keep text-sm font-bold leading-6 text-[#b91c1c]">
                        상담은 별도 방문 없이 서면 또는 유선 중 본인이 원하는
                        방식으로 진행할 수 있습니다.
                      </p>
                      <p className="mt-2 break-keep text-sm font-semibold leading-6 text-slate-700">
                        사건 경위, 현재 상황, 재발 위험요인, 생활환경 및 향후
                        실천계획 등을 상담으로 확인하며,{" "}
                        <strong className="font-black text-slate-950">
                          상담의견서와 기관 탄원서
                        </strong>
                        는 실제 상담내용과 확인 가능한 사실을 바탕으로
                        작성·발급됩니다.
                      </p>
                    </div>
                  </aside>
                </div>
                <DocumentDesk />
              </div>
            </section>

            <section className="bg-[#f2eee6] px-4 py-14 sm:px-6 md:py-20 lg:px-8">
              <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(320px,0.8fr)]">
                <div>
                  <SectionTitle title="리셋재범방지교육센터의 특징과 운영기관" />
                  <div className="mt-6 max-w-3xl space-y-5 break-keep text-base leading-8 text-slate-700 sm:text-lg sm:leading-9">
                    <p>
                      리셋 재범방지교육센터는 보듬심리상담센터가 운영하는 민간
                      온라인 재범방지교육 서비스입니다.
                    </p>
                    <p>
                      교육생이 단순히 영상을 재생하고 수료증만 받는 것이 아니라,
                      교육내용을 이해하고 자신의 생활에 적용할 수 있도록 과정과
                      양형자료를 함께 구성하고 있습니다.
                    </p>
                    <p>
                      단순히 많은 자료를 제공하는 것보다, 교육내용과 재범방지
                      노력이 충실하게 반영될 수 있도록 과정별 교육과 양형자료를
                      구성합니다.
                    </p>
                    <p>
                      이용 중 어려움이 있거나 발급자료에 문제가 있는 경우
                      고객센터에서 직접 확인해 드립니다.
                    </p>
                  </div>
                  <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <Link
                      href="/courses"
                      className={buttonClass(
                        "primary",
                        "lg",
                        "rounded-lg px-6 font-black shadow-none",
                      )}
                    >
                      수강 신청하기
                    </Link>
                    <Link
                      href="/about#support"
                      className={buttonClass(
                        "secondary",
                        "lg",
                        "rounded-lg px-6 font-black shadow-none",
                      )}
                    >
                      고객센터 확인
                    </Link>
                  </div>
                </div>
                <dl className="border border-slate-300 bg-white p-5 sm:p-6">
                  {operatorInfo.map(([label, value]) => (
                    <div
                      key={label}
                      className="grid gap-1 border-b border-slate-200 py-3 last:border-b-0 sm:grid-cols-[8.5rem_1fr]"
                    >
                      <dt className="text-base font-black text-slate-950">
                        {label}
                      </dt>
                      <dd className="text-base leading-7 text-slate-700">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
            <section
              id="legacy-process"
              className="!hidden bg-white px-4 py-14 sm:px-6 md:py-20 lg:px-8"
              aria-hidden="true"
            >
              <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <div>
                  <SectionTitle
                    title="이용절차"
                    body="신청부터 자료 확인까지 한 번의 절차로 안내합니다."
                  />
                  <ol className="mt-7 space-y-5">
                    {useSteps.map(([title, body], index) => (
                      <li
                        key={title}
                        className="grid grid-cols-[2.75rem_1fr] gap-4 border-t border-slate-200 pt-5"
                      >
                        <span className="text-base font-black text-[#176b68]">
                          {index + 1}.
                        </span>
                        <div>
                          <h3 className="text-lg font-black text-slate-950">
                            {title}
                          </h3>
                          <p className="mt-1 break-keep text-base leading-7 text-slate-700">
                            {body}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <SectionTitle title="FAQ" />
                  <div className="mt-7 grid gap-3">
                    {processFaqs.map(([question, answer]) => (
                      <details
                        key={question}
                        className="border border-slate-200 bg-white p-5"
                      >
                        <summary className="cursor-pointer break-keep text-lg font-black leading-7 text-slate-950">
                          {question}
                        </summary>
                        <p className="mt-3 break-keep text-base leading-8 text-slate-700">
                          {answer}
                        </p>
                      </details>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <BusinessInquiry />
          </>
        )}
      </div>
      <HomeSharedLower
        faqs={homeFaqs}
        operatorInfo={operatorInfo}
        supportEmailHref={siteInfo.supportEmailHref}
        supportEmail={siteInfo.supportEmail}
        supportPhoneHref={siteInfo.supportPhoneHref}
        supportPhone={siteInfo.supportPhone}
        columns={COLUMNS_LINKED ? <HomeColumns /> : null}
      >
        <HomeSearchIntentGuide />
        <HomeReviews />
      </HomeSharedLower>
      </main>
    </>
  );
}
