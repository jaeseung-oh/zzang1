"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { HomePickPlan, HomePlanTier } from "@/lib/course/home-picker-types";
import { siteInfo } from "@/lib/site-info";
import { PlanMaterials, PlanOptions, PlanTotal, readPick, savePick, won } from "@/app/components/home/plan-parts";
import styles from "@/app/components/home/home.module.css";
import page from "@/app/components/course-detail.module.css";

const whoFor: Record<HomePlanTier, string> = {
  basic: "수료증이 빨리 필요한 분",
  advanced: "배운 내용까지 보여 주고 싶은 분",
  counseling: "전문가 의견서까지 필요한 분",
};

// The plan step of a course page: the same plans, materials and pay link as the home page picker,
// with the course already fixed.
export default function CoursePlanPicker({ courseId, title, plans, family }: { courseId: string; title: string; plans: HomePickPlan[]; family?: { price: number; href: string } }) {
  const [tier, setTier] = useState<HomePlanTier | "">("");
  const [asked, setAsked] = useState(false);
  const [barHidden, setBarHidden] = useState(true);
  const root = useRef<HTMLElement>(null);
  const step = useRef<HTMLFieldSetElement>(null);
  const plan = plans.find((item) => item.tier === tier);

  useEffect(() => {
    // Coming back from the order page, or from the home page with this course chosen, keeps the plan.
    const saved = readPick();
    if (saved.courseId === courseId && plans.some((item) => item.tier === saved.tier)) setTier(saved.tier);
    // The fixed bar stays away while the first screen or this section is visible.
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)));
      setBarHidden(visible.size > 0);
    });
    [root.current, document.querySelector("[data-course-hero]")].forEach((element) => element && observer.observe(element));
    return () => observer.disconnect();
  }, [courseId, plans]);

  function choose(next: HomePlanTier) {
    setTier(next);
    setAsked(false);
    savePick(courseId, next);
  }

  function askForPlan() {
    setAsked(true);
    step.current?.scrollIntoView({ block: "start" });
    step.current?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
  }

  return (
    <section id="plan" ref={root} className={`${styles.section} ${styles.pick}`} aria-labelledby="course-plan-title">
      <span id="course-products" className={page.anchor} />
      <div className={styles.inner}>
        <h2 id="course-plan-title" className={styles.title}>{title} 신청</h2>
        <p className={styles.lead}>과정 하나만 고르면 바로 결제할 수 있어요.</p>
        <div className={styles.pickGrid}>
          <div className={styles.pickColumn}>
            <fieldset ref={step} className={`${styles.step} ${styles.stepFill}`}>
              <legend className={styles.stepLegend}>어디까지 준비할까요?</legend>
              <PlanOptions plans={plans} tier={tier} onChoose={choose} describe={(item) => whoFor[item.tier]} />
              <p className={page.ask} role="alert">{asked ? "과정을 골라 주세요" : ""}</p>
            </fieldset>
            {family ? (
              <Link href={family.href} prefetch={false} className={page.family}>
                <strong>가족과 함께 준비하는 과정도 있어요</strong>
                <span>가족참여 종합과정 {won(family.price)}</span>
              </Link>
            ) : null}
          </div>
          <div className={styles.pickColumn}>
            <div className={`${styles.summary} ${styles.stepFill}`}>
              <h3 className={styles.summaryTitle}>선택한 내용</h3>
              <dl className={styles.summaryFacts} aria-live="polite">
                <div><dt>교육</dt><dd>{title}</dd></div>
                <div><dt>과정</dt><dd>{plan ? plan.name : "아직 고르지 않았어요"}</dd></div>
              </dl>
              <PlanMaterials plan={plan} empty="과정을 고르면 여기에서 보여 드려요." />
              <PlanTotal plan={plan} action={plan ? (
                <Link href={plan.href} prefetch={false} className={styles.payButton}>결제하러 가기</Link>
              ) : (
                <button type="button" className={styles.pendingButton} onClick={askForPlan}>결제하러 가기</button>
              )} />
              <p className={styles.note}>궁금한 점은 전화로 물어보세요. <a className={page.phone} href={siteInfo.supportPhoneHref}>{siteInfo.supportPhone}</a></p>
            </div>
          </div>
        </div>
      </div>

      <div className={page.bar} hidden={barHidden}>
        <div className={styles.inner}>
          <p>{plan ? <><span>{plan.name}</span> <strong>{won(plan.price)}</strong></> : <span>과정을 아직 고르지 않았어요</span>}</p>
          {plan ? (
            <Link href={plan.href} prefetch={false} className={styles.stickyPay}>결제하러 가기</Link>
          ) : (
            <button type="button" className={page.barPick} onClick={askForPlan}>과정 고르기</button>
          )}
        </div>
      </div>
    </section>
  );
}
