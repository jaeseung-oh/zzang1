"use client";

import Link from "next/link";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { CourseRecommendation } from "@/app/components/conversion-tools";
import styles from "./home-premium-intro.module.css";
import { siteInfo } from "@/lib/site-info";

type IconName = "clock" | "book" | "files" | "filePen" | "fileCheck" | "message" | "download" | "user" | "search" | "list";

export function LineIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z"/><path d="m15.2 10.7 1.3 1.3 2.5-3"/></>,
    files: <><path d="M7 3h8l4 4v11H7zM15 3v4h4M4 6v15h12M10 10h6m-6 4h6"/></>,
    filePen: <><path d="M15 21H5V3h9l4 4v3M14 3v4h4M8 10h4m-4 4h2"/><path d="m13 20 .8-3.4 5-5a1.6 1.6 0 0 1 2.3 2.3l-5 5L13 20Zm4.5-7.1 2.3 2.3"/></>,
    fileCheck: <><path d="M5 3h9l5 5v13H5zM14 3v5h5"/><path d="m8 14 2.5 2.5 5-5"/></>,
    message: <><path d="M4 4h16v12H9l-5 4z"/><path d="M8 9h8M8 12h5"/></>,
    download: <><path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 19h16"/></>,
    user: <><circle cx="9" cy="8" r="3.5"/><path d="M3 20c.7-4 2.7-6 6-6 2.2 0 3.9.9 4.9 2.7M18 10v7M14.5 13.5h7"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.2 15.2 5 5M8 10.7l1.7 1.7 3.5-4"/></>,
    list: <><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5"/></svg>;
}

const heroDocuments = [
  {
    key: "detail",
    title: "심리상담의견서",
    src: "/images/%EC%8B%AC%EB%A6%AC%EC%83%81%EB%8B%B4%EC%9D%98%EA%B2%AC%EC%84%9C%20%EC%83%98%ED%94%8C.png",
    width: 497,
    height: 727,
  },
  {
    key: "basic",
    title: "교육 수료증",
    src: "/images/%EC%88%98%EB%A3%8C%EC%A6%9D%20%EC%B5%9C%EC%8B%A0%EC%83%98%ED%94%8C.png",
    width: 602,
    height: 847,
  },
  {
    key: "cognitive",
    title: "인지행동 교육 이수증",
    src: "/images/%EC%9D%B8%EC%A7%80%ED%96%89%EB%8F%99%EC%9D%B4%EC%88%98%EC%A6%9D%20%EC%83%98%ED%94%8C.png",
    width: 500,
    height: 707,
  },
] as const;

type HeroDocument = (typeof heroDocuments)[number];

function EducationDocumentShowcase() {
  const [selected, setSelected] = useState<HeroDocument | null>(null);

  useEffect(() => {
    if (!selected) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [selected]);

  return (
    <>
      <div className={styles.showcase} aria-label="실제 제공자료 미리보기">
        <div className={styles.supportNotice} aria-label="고객센터 문의 안내">
          <span className={styles.supportLabel}>고객 상담 안내</span>
          <p>궁금한 사항은 <a href="tel:01077278619">010-7727-8619</a>로 문의해 주세요. 상담 가능 시간: {siteInfo.supportHours.replace(/\s*\(.*\)$/, "")}</p>
          <p className={styles.supportFollowUp}>부재 시 확인하는 대로 순차적으로 연락드리겠습니다.</p>
        </div>
        <p className={styles.showcaseEyebrow}>실제 제공자료 미리보기</p>
        <div className={styles.documentStage}>
          {heroDocuments.map((document) => (
            <button
              key={document.key}
              type="button"
              className={`${styles.documentPreview} ${styles[`${document.key}Document`]}`}
              onClick={() => setSelected(document)}
              aria-label={`${document.title} 크게 보기`}
            >
              <span className={styles.documentImage}>
                <img
                  src={document.src}
                  alt={`${document.title} 공개용 예시`}
                  width={document.width}
                  height={document.height}
                  decoding="async"
                  fetchPriority={document.key === "basic" ? "high" : "auto"}
                />
              </span>
              <span className={styles.documentLabel}>{document.title}</span>
            </button>
          ))}
        </div>
        <aside className={styles.counselingPanel} aria-label="심리상담 종합과정 안내">
          <div>
            <strong>심리상담 종합과정</strong>
            <span>심화이수과정 전체 + 개별 상담의견서·기관탄원서</span>
          </div>
          <small>실제 상담 및 내용 검토 완료 후 발급</small>
        </aside>
      </div>
      {selected ? (
        <div
          className={styles.previewBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label={`${selected.title} 확대 보기`}
          onClick={() => setSelected(null)}
        >
          <div className={styles.previewDialog} onClick={(event) => event.stopPropagation()}>
            <div className={styles.previewHeader}>
              <div>
                <span>DOCUMENT PREVIEW</span>
                <h2>{selected.title}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="확대 보기 닫기">×</button>
            </div>
            <div
              className={styles.previewBody}
              role="button"
              tabIndex={0}
              aria-label={`${selected.title} 확대 보기 닫기`}
              onClick={() => setSelected(null)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelected(null);
                }
              }}
            >
              <img src={selected.src} alt={`${selected.title} 확대 예시`} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

type ServiceFeature = {
  icon: IconName;
  title: string;
  text: ReactNode;
  benefit: string;
  label?: string;
  note?: string;
  wide?: boolean;
  link?: { href: string; label: string };
};

const features: ServiceFeature[] = [
  {
    icon: "clock",
    title: "시간이 부족하다면, 지금 바로 준비하세요.",
    text: <>별도의 방문이나 교육 일정 조율 없이 <strong>24시간 온라인 수강</strong>이 가능합니다. 교육이수 완료 후 증빙자료를 <strong>즉시 발급</strong>받아 <strong>PDF로 저장</strong>할 수 있습니다.</>,
    benefit: "24시간 온라인 수강 · 교육이수자료 즉시 발급",
  },
  {
    icon: "files",
    label: "심화이수과정과 심리상담 종합과정에서 제공",
    title: "교육이수상세내역서를 통한 주요교육수강 내역 양형자료 제출",
    text: <>단순한 교육수료증을 넘어, 실제 학습한 교육내용과 세부 이수기록을 상세하게 담아 <strong>법원·검찰에 양형자료로 제출할 수 있는 A4 약 3장 분량의 교육이수상세내역서</strong>를 제공합니다.</>,
    benefit: "실제 교육내용 · 세부 이수기록 · 상세한 교육이수 증빙",
  },
  {
    icon: "filePen",
    title: "한 번의 교육과정으로, 더욱 충실한 양형자료 준비.",
    text: <>재발방지계획서, 실천계획서, 서약서, 반성문, 교육소감문 등 자신의 반성과 구체적인 변화 의지를 직접 작성하고 정리할 수 있는 <strong>전문 작성자료</strong>를 함께 제공합니다.</>,
    benefit: "별도로 작성자료를 찾아야 하는 번거로움 최소화",
  },
  {
    icon: "book",
    title: "구속·수감 중이라도 양형자료를 준비할 수 있습니다.",
    text: <>온라인 수강이 어려운 수용자를 위해 전문 서면교육 교재를 제공합니다. 교육수료증과 교육이수상세내역서부터 자필 작성자료, <strong>개인별 맞춤형 기관종합의견서</strong>까지 체계적인 양형자료 준비를 지원합니다.</>,
    benefit: "수용자 전용 서면교육 · 가족 및 변호인 대리 신청 가능",
    note: "기관종합의견서는 수용자 심화과정에서 제공됩니다.",
    wide: true,
    link: { href: "/prison-education/", label: "수용자 전문교육 바로가기" },
  },
  {
    icon: "message",
    label: "심리상담 종합과정 별도 제공",
    title: "정형화된 자료를 넘어, 나의 상황과 변화까지.",
    text: <>개별 심리상담을 통해 사건의 배경과 심리적 특성, 반성의 내용 및 재범방지 노력을 세심하게 반영한 <strong>개인 맞춤형 심리상담의견서·기관탄원서</strong>를 제공합니다.</>,
    benefit: "개별 심리상담 · 개인별 맞춤형 전문 상담문서",
  },
];

const featureNotice = "※ 교육이수 증빙자료는 해당 교육과정의 이수요건 충족 후 발급됩니다. 심리상담 관련 문서는 상담 완료 및 검토 후 발급되며, 수용자교육 관련 문서는 서면교육 이수 및 제출자료 확인 후 발급됩니다. 교육과정별 제공자료 및 발급 조건은 상이합니다.";

function FeatureCard({ feature, mobile = false }: { feature: ServiceFeature; mobile?: boolean }) {
  const className = mobile ? styles.mobileFeatureCard : [styles.featureCard, feature.wide && styles.featureWide].filter(Boolean).join(" ");

  return (
    <article className={className}>
      <div className={styles.featureIcon}><LineIcon name={feature.icon} /></div>
      <div className={styles.featureContent}>
        {feature.label ? <p className={styles.featureLabel}>{feature.label}</p> : null}
        <h3 className={styles.featureTitle}>
          <a className={styles.featureCourseLink} href={feature.link?.href ?? (mobile ? "#mobile-course-grid" : "#courses")}>
            {feature.title}
          </a>
        </h3>
        <p className={styles.featureText}>{feature.text}</p>
        <p className={styles.featureBenefit}>{feature.benefit}</p>
        {feature.note ? <p className={styles.featureNote}>{feature.note}</p> : null}
        {feature.link ? (
          <Link className={styles.featureLink} href={feature.link.href}>
            {feature.link.label} <ArrowIcon />
          </Link>
        ) : null}
      </div>
    </article>
  );
}

const steps: { number: string; icon: IconName; mobileIcon?: IconName; title: string; mobileLines: string[]; href?: string; mobileTarget?: string }[] = [
  { number: "01", icon: "user", title: "회원가입", mobileLines: ["회원가입"], href: "/signup/" },
  { number: "02", icon: "search", title: "내 사건 유형 확인", mobileLines: ["내 사건", "유형 선택"], href: "#courses", mobileTarget: "#mobile-course-grid" },
  { number: "03", icon: "list", mobileIcon: "book", title: "필요한 교육 수준 선택", mobileLines: ["교육과정", "선택·수강"], href: "/courses/" },
  { number: "04", icon: "download", mobileIcon: "fileCheck", title: "수료증 등 양형자료 즉시 출력 및 PDF 저장", mobileLines: ["양형자료", "즉시 출력", "PDF 저장"] },
];

// #courses is hidden below the md breakpoint, where the same case-type guide is
// rendered as #mobile-course-grid. Keep the link's href and only redirect the
// scroll when its own target is not displayed, clearing the sticky header.
function scrollToVisibleTarget(event: MouseEvent<HTMLAnchorElement>, href: string, mobileTarget?: string) {
  if (!mobileTarget) return;
  const own = document.querySelector<HTMLElement>(href);
  if (own && own.getClientRects().length > 0) return;
  const target = document.querySelector<HTMLElement>(mobileTarget);
  if (!target) return;
  event.preventDefault();
  const header = document.querySelector<HTMLElement>("header.global-site-header");
  const offset = (header ? header.getBoundingClientRect().height : 0) + 8;
  const top = target.getBoundingClientRect().top + window.scrollY - offset;
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.history.pushState(null, "", mobileTarget);
  window.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "auto" });
}

export default function HomePremiumIntro({
  children,
  basicPrice,
  courseCount,
}: {
  children?: ReactNode;
  basicPrice: string;
  courseCount: number;
}) {
  const keyFacts = [
    { label: "교육비", value: `${basicPrice}부터`, note: "기본 수료과정 기준" },
    { label: "수강시간", value: "약 1시간 이내", note: "기본과정 기준" },
    { label: "수료증", value: "이수 즉시 발급", note: "PDF 저장 · 발급번호 진위확인" },
    { label: "전문교육", value: `${courseCount}개 사건유형별`, note: "온라인 재범방지교육" },
  ];
  return (
    <div className={styles.root}>
      <section className={styles.hero} aria-labelledby="home-premium-title">
        <div className={styles.heroGlow} />
        <img
          src="/images/home/justice-scales-hero.webp"
          width={1200}
          height={800}
          loading="eager"
          fetchPriority="low"
          alt=""
          aria-hidden="true"
          className={styles.heroJusticeScales}
          decoding="async"
        />
        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>온라인 재범방지교육 전문기관</p>
            <h1 id="home-premium-title"><strong>온라인 재범방지교육</strong><span>및 양형자료 준비</span></h1>
            <p className={styles.heroSubtitle}>사건 이후, 준비 없이<br className={styles.mobileBreak} /> <strong>결과만 기다리시겠습니까?</strong></p>
            <dl className={styles.keyFacts} aria-label="교육 핵심 안내">
              {keyFacts.map((fact) => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd><strong>{fact.value}</strong><small>{fact.note}</small></dd>
                </div>
              ))}
            </dl>
            <p className={styles.description}>사건유형별 온라인 재범방지교육부터 인지행동·준법의식 심화이수, 개별 맞춤형 심리상담까지.<span className={styles.descriptionClosing}>빠르게 시작하고, 체계적으로 준비하세요.</span></p>
            <div className={styles.actions}>
              <a href="#courses" className={`${styles.primaryCta} ${styles.desktopRecommendation}`}>내 사건에 맞는 교육 시작하기</a>
              <a href="#mobile-course-grid" className={`${styles.primaryCta} ${styles.mobileCourseCta}`}>내 사건에 맞는 교육 시작하기</a>
              <CourseRecommendation triggerLabel="나에게 필요한 과정 원스톱 찾기" className={`${styles.secondaryCta} ${styles.desktopOneStop}`} />
              <CourseRecommendation triggerLabel="나에게 맞는 과정 원스톱 찾기" className={`${styles.secondaryCta} ${styles.mobileOneStop}`} />
              <a href="#plan-comparison" className={`${styles.secondaryCta} ${styles.desktopCompare}`}>과정별 구성 비교하기</a>
            </div>
            <div className={styles.heroAssurance}>
              <p className={styles.materials}>수료증 <span aria-hidden="true">·</span> 심화교육 이수자료 <span aria-hidden="true">·</span> 심리상담의견서 <span aria-hidden="true">·</span> 기관탄원서</p>
              <p className={styles.trustLine}>모바일·태블릿·PC 어디서나 수강 가능 <span aria-hidden="true">|</span> 심리상담사 1급 운영 전문 심리상담 <span aria-hidden="true">|</span> 수용자 서면교육 진행</p>
              <p className={styles.documentNote}>수료증은 신청한 과정의 모든 강의를 끝까지 수강하면 내 강의실에서 바로 확인·출력하고 PDF로 저장할 수 있습니다. 개별 심리상담의견서 및 기관탄원서는 심리상담 종합과정에서 상담과 검토 완료 후 제공됩니다.</p>
              <p className="mt-2 break-keep text-xs font-semibold leading-5 text-slate-300"><strong className="text-white">양형자료, 수료증에서 끝내지 마세요.</strong> 종합과정에서는 매일의 실천·성찰을 기록해 A4 PDF로 정리할 수 있습니다. <Link href="/courses/?plan=counseling" className="ml-1 font-black text-[#E2C48B] underline underline-offset-4">자세히 보기</Link></p>
            </div>
          </div>
          <EducationDocumentShowcase />
        </div>
      </section>

      {children}

      <section className={styles.features} aria-label="핵심 서비스 특징">
        <div className={styles.featureGrid}>
          {features.map((feature) => <FeatureCard key={feature.icon} feature={feature} />)}
        </div>
        <p className={styles.featureNotice}>{featureNotice}</p>
      </section>

      <details className={styles.mobileFeatures}>
        <summary>리셋재범방지교육센터의 특징</summary>
        <div>{features.map((feature) => <FeatureCard key={feature.icon} feature={feature} mobile />)}</div>
        <p className={styles.featureNotice}>{featureNotice}</p>
      </details>

      <section className={styles.process} id="process" aria-labelledby="home-process-title">
        <div className={styles.processInner}>
          <h2 id="home-process-title">이용방법</h2>
          <ol className={styles.stepGrid}>
            {steps.map((step, index) => {
              const content = (
                <>
                  <div className={styles.stepTop}>
                    <span>STEP {step.number}</span>
                    <div className={`${styles.stepIcon} ${step.mobileIcon ? styles.desktopStep : ""}`}><LineIcon name={step.icon} /></div>
                    {step.mobileIcon ? <div className={`${styles.stepIcon} ${styles.mobileStepIcon}`}><LineIcon name={step.mobileIcon} /></div> : null}
                  </div>
                  <p className={styles.desktopStep}>{step.title}</p>
                  <p className={styles.mobileStepLabel}>
                    {step.mobileLines.map((line) => <span key={line}>{line}</span>)}
                  </p>
                  {step.href ? <span className={styles.stepArrow}><ArrowIcon /></span> : null}
                </>
              );
              return <li className={styles.stepItem} key={step.number}>{step.href ? <Link href={step.href} className={styles.stepCard} onClick={(event) => scrollToVisibleTarget(event, step.href!, step.mobileTarget)}>{content}</Link> : <div className={`${styles.stepCard} ${styles.stepStatic}`}>{content}</div>}{index < steps.length - 1 ? <span className={styles.connector}><ArrowIcon /></span> : null}</li>;
            })}
          </ol>
          <div className={styles.mobileProcessNotice}>
            <LineIcon name="clock" />
            <p><strong>약 1시간 이내 교육 수료 및 즉시 발급</strong><small>(기본과정 기준)</small></p>
          </div>
        </div>
      </section>
    </div>
  );
}
