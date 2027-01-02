"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { COURSE_RECOMMENDED_EVENT, CourseRecommendation } from "@/app/components/conversion-tools";
import { COURSE_SEARCHED_EVENT, homePickerFirst, type HomePickCourse, type HomePlanTier } from "@/lib/course/home-picker-types";
import { siteInfo } from "@/lib/site-info";
import { PlanMaterials, PlanOptions, PlanTotal, readPick, savePick, won } from "./plan-parts";
import PlanCards, { type PlanSamples } from "./plan-cards";
import styles from "./home.module.css";
import cards from "./plan-cards.module.css";

// `samples`: only the home page passes them; it then shows the comparison cards instead of the short plan list.
// `pageTitle`: the course list opens with the picker, so its heading is that page's h1.
export default function HomePicker({ courses, pageTitle, samples }: { courses: HomePickCourse[]; pageTitle?: string; samples?: PlanSamples }) {
  const [courseId, setCourseId] = useState("");
  const [tier, setTier] = useState<HomePlanTier | "">("");
  const [showAll, setShowAll] = useState(false);
  const [inView, setInView] = useState(true);
  const root = useRef<HTMLElement>(null);
  const caseStep = useRef<HTMLFieldSetElement>(null);
  const planStep = useRef<HTMLFieldSetElement>(null);

  const course = courses.find((item) => item.id === courseId);
  // Before a course is chosen the plan list shows the first course's plans; the pay button stays off.
  const plans = (course ?? courses[0]).plans;
  const chosenTier = plans.find((item) => item.tier === tier);
  const plan = course ? chosenTier : undefined;
  const restCount = courses.length - homePickerFirst.length;

  function choose(nextCourseId: string, nextTier: HomePlanTier | "") {
    const next = courses.find((item) => item.id === nextCourseId);
    const keptTier = next && !next.plans.some((item) => item.tier === nextTier) ? "" : nextTier;
    setCourseId(next ? nextCourseId : "");
    setTier(keptTier);
    if (next && !homePickerFirst.includes(next.id)) setShowAll(true);
    savePick(next ? nextCourseId : "", keptTier);
  }

  useEffect(() => {
    const saved = readPick();
    // Older links open the course list with a plan in the address (/courses/?plan=advanced).
    const linkedTier = new URLSearchParams(window.location.search).get("plan") || "";
    if (saved.courseId || saved.tier) choose(saved.courseId, saved.tier);
    else if (courses[0].plans.some((item) => item.tier === linkedTier)) choose("", linkedTier as HomePlanTier);
    // The existing diagnosis dialog reports its result here, so the picker shows the recommended course.
    const applyRecommendation = (event: Event) => {
      const { categoryId, productId } = (event as CustomEvent<{ categoryId: string; productId: string }>).detail;
      const recommended = courses.find((item) => item.id === categoryId);
      const recommendedPlan = recommended?.plans.find((item) => item.productId === productId);
      if (recommended && recommendedPlan) choose(recommended.id, recommendedPlan.tier);
    };
    window.addEventListener(COURSE_RECOMMENDED_EVENT, applyRecommendation);
    // The search box at the top of the home page chooses the case here; the plan is still the visitor's choice.
    const applySearch = (event: Event) => {
      const { courseId: found } = (event as CustomEvent<{ courseId: string }>).detail;
      flushSync(() => choose(found, readPick().tier));
      const option = caseStep.current?.querySelector<HTMLInputElement>("input:checked");
      const position = option?.closest("label")?.getBoundingClientRect().top;
      if (position === undefined) return;
      // The chosen case and the plans below it are both in view.
      window.scrollBy({ top: position - 150, behavior: "auto" });
      option?.focus({ preventScroll: true });
    };
    window.addEventListener(COURSE_SEARCHED_EVENT, applySearch);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    if (root.current) observer.observe(root.current);
    return () => {
      window.removeEventListener(COURSE_RECOMMENDED_EVENT, applyRecommendation);
      window.removeEventListener(COURSE_SEARCHED_EVENT, applySearch);
      observer.disconnect();
    };
    // Runs once: `courses` is fixed page data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function goToStep(step: HTMLFieldSetElement | null) {
    step?.scrollIntoView({ block: "start" });
    step?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
  }

  return (
    <section id="pick" ref={root} className={`${styles.section} ${styles.pick}`} aria-labelledby="home-pick-title">
      <div className={styles.inner}>
        {pageTitle
          ? <h1 id="home-pick-title" className={styles.title}>{pageTitle}</h1>
          : <h2 id="home-pick-title" className={styles.title}>내 사건에 맞는 재범방지교육 신청</h2>}
        <p className={styles.lead}>두 가지만 고르면 바로 결제할 수 있어요.</p>

        <div className={styles.pickGrid}>
          <div className={styles.pickColumn}>
            <fieldset ref={caseStep} className={styles.step}>
              <legend className={styles.stepLegend}><span className={styles.stepNumber}>1단계</span> 어떤 사건인가요?</legend>
              <div className={styles.caseGrid}>
                {courses.map((item) => (
                  <label key={item.id} className={styles.caseOption} hidden={!showAll && !homePickerFirst.includes(item.id)}>
                    <input type="radio" name="home-pick-case" value={item.id} checked={courseId === item.id} onChange={() => choose(item.id, tier)} />
                    <span>{item.name}</span>
                  </label>
                ))}
              </div>
              <button type="button" className={styles.moreButton} aria-expanded={showAll} onClick={() => setShowAll((open) => !open)}>
                {showAll ? "다른 사건 접기" : `다른 사건 ${restCount}개 더 보기`}
              </button>
            </fieldset>

            <fieldset ref={planStep} className={`${styles.step} ${styles.stepFill}`}>
              <legend className={styles.stepLegend}><span className={styles.stepNumber}>2단계</span> {samples ? "나에게 맞는 과정을 골라주세요" : "어디까지 준비할까요?"}</legend>
              {samples
                ? <PlanCards plans={plans} tier={tier} onChoose={(next) => choose(courseId, next)} samples={samples} />
                : <PlanOptions plans={plans} tier={tier} onChoose={(next) => choose(courseId, next)} />}
            </fieldset>
          </div>

          <div className={styles.pickColumn}>
            <div className={`${styles.summary} ${styles.stepFill}`}>
              <h3 className={styles.summaryTitle}>선택한 내용</h3>
              <dl className={styles.summaryFacts} aria-live="polite">
                <div><dt>교육</dt><dd>{course ? course.title : "아직 고르지 않았어요"}</dd></div>
                <div><dt>과정</dt><dd>{chosenTier ? chosenTier.name : "아직 고르지 않았어요"}</dd></div>
              </dl>
              <PlanMaterials plan={plan} empty="사건과 과정을 고르면 여기에서 보여 드려요." />
              <PlanTotal plan={plan} action={plan ? (
                <Link href={plan.href} prefetch={false} className={styles.payButton}>{samples ? `${plan.name} ${won(plan.price)} 신청하기` : "결제하러 가기"}</Link>
              ) : samples && !chosenTier ? (
                <button type="button" className={`${styles.pendingButton} ${cards.payDisabled}`} disabled>과정을 선택해 주세요</button>
              ) : (
                <button type="button" className={styles.pendingButton} onClick={() => goToStep(course ? planStep.current : caseStep.current)}>
                  {course ? "과정을 골라 주세요" : "사건을 골라 주세요"}
                </button>
              )} />
            </div>
            <div className={styles.helpBox}>
              <h3>무엇을 고를지 모르겠다면</h3>
              <p>질문에 답하면 추천해 드려요. <span className={styles.nowrap}>전화 <a href={siteInfo.supportPhoneHref}>{siteInfo.supportPhone}</a></span></p>
              <CourseRecommendation triggerLabel="나에게 맞는 교육 찾기" className={styles.blueButton} />
            </div>
          </div>
        </div>
      </div>

      <div className={styles.stickyBar} hidden={inView}>
        {plan ? (
          <Link href={plan.href} prefetch={false} className={styles.stickyPay}>{won(plan.price)} 결제하러 가기</Link>
        ) : (
          <CourseRecommendation triggerLabel="나에게 맞는 교육 찾기" className={styles.stickyFind} />
        )}
        <a href={siteInfo.supportPhoneHref} data-ga-event="customer_center_click" data-ga-location="mobile_sticky" className={styles.stickyCall} aria-label="전화 문의하기">문의하기</a>
      </div>
    </section>
  );
}
