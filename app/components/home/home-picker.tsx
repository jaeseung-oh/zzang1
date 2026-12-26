"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { COURSE_RECOMMENDED_EVENT, CourseRecommendation } from "@/app/components/conversion-tools";
import { homePickerFirst, type HomePickCourse, type HomePlanTier } from "@/lib/course/home-picker-types";
import { siteInfo } from "@/lib/site-info";
import styles from "./home.module.css";

// Kept in this tab only: the case type can be sensitive, so it is not put in the address, in
// localStorage or in any analytics event. A new window starts empty.
const STORAGE_KEY = "resetedu:home-pick";
const won = (value: number) => value.toLocaleString("ko-KR") + "원";

export default function HomePicker({ courses }: { courses: HomePickCourse[] }) {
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
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ courseId: next ? nextCourseId : "", tier: keptTier }));
    } catch {
      // Without storage the choice still works, it is only not restored on return.
    }
  }

  useEffect(() => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || "{}");
      if (saved.courseId || saved.tier) choose(String(saved.courseId || ""), saved.tier || "");
    } catch {
      // Ignore a broken value.
    }
    // The existing diagnosis dialog reports its result here, so the picker shows the recommended course.
    const applyRecommendation = (event: Event) => {
      const { categoryId, productId } = (event as CustomEvent<{ categoryId: string; productId: string }>).detail;
      const recommended = courses.find((item) => item.id === categoryId);
      const recommendedPlan = recommended?.plans.find((item) => item.productId === productId);
      if (recommended && recommendedPlan) choose(recommended.id, recommendedPlan.tier);
    };
    window.addEventListener(COURSE_RECOMMENDED_EVENT, applyRecommendation);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    if (root.current) observer.observe(root.current);
    return () => {
      window.removeEventListener(COURSE_RECOMMENDED_EVENT, applyRecommendation);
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
        <h2 id="home-pick-title" className={styles.title}>내 사건에 맞는 재범방지교육 신청</h2>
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
              <legend className={styles.stepLegend}><span className={styles.stepNumber}>2단계</span> 어디까지 준비할까요?</legend>
              <div className={styles.planList}>
                {plans.map((item) => (
                  <label key={item.tier} className={styles.planOption}>
                    <input type="radio" name="home-pick-plan" value={item.tier} checked={tier === item.tier} onChange={() => choose(courseId, item.tier)} />
                    <span className={styles.planBody}>
                      <span className={styles.planHead}><strong>{item.name}</strong> <strong>{won(item.price)}</strong></span>
                      <span className={styles.planSummary}>{item.summary}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className={styles.pickColumn}>
            <div className={`${styles.summary} ${styles.stepFill}`}>
              <h3 className={styles.summaryTitle}>선택한 내용</h3>
              <dl className={styles.summaryFacts} aria-live="polite">
                <div><dt>교육</dt><dd>{course ? course.title : "아직 고르지 않았어요"}</dd></div>
                <div><dt>과정</dt><dd>{chosenTier ? chosenTier.name : "아직 고르지 않았어요"}</dd></div>
              </dl>
              <h4 className={styles.materialsTitle}>받는 자료</h4>
              {plan ? (
                <ul className={styles.materials}>
                  {plan.materials.map((item) => (
                    <li key={item.label}><span>{item.label}</span>{item.written ? <span className={styles.writtenTag}>작성자료</span> : null}</li>
                  ))}
                </ul>
              ) : (
                <p className={styles.materialsEmpty}>사건과 과정을 고르면 여기에서 보여 드려요.</p>
              )}
              {plan ? <p className={styles.note}>작성자료는 예시문을 참고해 본인이 직접 쓰는 서류예요.</p> : null}
              {plan?.tier === "counseling" ? <p className={styles.note}>상담의견서와 기관탄원서는 상담과 검토가 끝난 뒤 받습니다.</p> : null}
              <p className={styles.total} aria-live="polite"><span>결제 금액</span> <strong>{plan ? won(plan.price) : "-"}</strong></p>
              {plan ? (
                <Link href={plan.href} prefetch={false} className={styles.payButton}>결제하러 가기</Link>
              ) : (
                <button type="button" className={styles.pendingButton} onClick={() => goToStep(course ? planStep.current : caseStep.current)}>
                  {course ? "과정을 골라 주세요" : "사건을 골라 주세요"}
                </button>
              )}
              <p className={styles.payNote}>로그인 후 결제합니다. 고른 내용은 그대로 남아요. 카드, 무통장 입금, 계좌이체를 쓸 수 있어요.</p>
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
