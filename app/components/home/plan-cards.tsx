"use client";

import { useRef } from "react";
import type { HomePickPlan, HomePlanTier } from "@/lib/course/home-picker-types";
import { trackEvent } from "@/lib/analytics/ga";
import { won } from "./plan-parts";
import type { Sample } from "./sample-image";
import home from "./home.module.css";
import styles from "./plan-cards.module.css";

export type PlanSamples = { detail: Sample; opinion: Sample };

const order: HomePlanTier[] = ["advanced", "counseling", "basic"];
const badges: Partial<Record<HomePlanTier, string>> = { advanced: "센터 추천", counseling: "1:1 개별 상담" };
const whoFor: Record<HomePlanTier, string> = {
  advanced: "교육 전후의 변화를 양형자료로 제대로 준비하고 싶은 분",
  counseling: "왜 반복되는지 상담으로 함께 짚어보고 싶은 분",
  basic: "핵심 교육과 수료증이 필요한 분",
};

// 준법의식 교육 adds one course, every other case adds two: counted from the product itself.
const addedCourses = (plan?: HomePickPlan) => plan?.materials.filter(({ label }) => /교육 및 (?:이수증|수료증)/.test(label)).length ?? 0;

function contents(plan: HomePickPlan): { base?: string; items: string[] } {
  if (plan.tier === "advanced") return { base: "기본 수료과정 전체", items: [`추가 교육 ${addedCourses(plan)}개`, "교육소감문, 반성문 자기점검 자료", "교육 상세내역서"] };
  if (plan.tier === "counseling") return { base: "심화이수과정 전체", items: ["개별 심리상담", "심리상담 의견서", "기관 탄원서", "실천·성찰 일일기록지"] };
  return { items: ["약 1시간 이내 교육", "수료증", "기본 작성자료"] };
}

// The plan step of the home page. Events carry the plan and its price only, never the case or the product ID
// (a product ID names the case).
export default function PlanCards({ plans, tier, onChoose, samples }: { plans: HomePickPlan[]; tier: string; onChoose: (tier: HomePlanTier) => void; samples: PlanSamples }) {
  const list = useRef<HTMLDivElement>(null);
  const advanced = plans.find((item) => item.tier === "advanced");

  function choose(plan: HomePickPlan, method: "card" | "upgrade") {
    onChoose(plan.tier);
    trackEvent("plan_select", { plan_tier: plan.tier, price: plan.price, method });
  }

  function upgrade(plan: HomePickPlan) {
    trackEvent("plan_upgrade_click", { plan_tier: plan.tier, price: plan.price });
    choose(plan, "upgrade");
    // The button disappears with the choice, so the focus moves to the card it chose.
    list.current?.querySelector<HTMLInputElement>('input[value="advanced"]')?.focus({ preventScroll: true });
  }

  return (
    <div>
      <p className={styles.lead}>모든 과정에 교육과 수료증이 포함돼요.</p>
      <div ref={list} className={styles.cards}>
        {order.flatMap((name) => plans.filter((item) => item.tier === name)).map((plan) => {
          const id = `home-plan-${plan.tier}`;
          const { base, items } = contents(plan);
          const badge = badges[plan.tier];
          return (
            <div key={plan.tier} className={styles.card} data-tier={plan.tier}>
              {/* Covers the whole card; the buttons below lie above it. */}
              <input type="radio" name="home-pick-plan" value={plan.tier} checked={tier === plan.tier} onChange={() => choose(plan, "card")}
                aria-labelledby={`${id}-name ${id}-price`} aria-describedby={`${badge ? `${id}-badge ` : ""}${id}-who ${id}-contents`} />
              <span className={styles.mark} aria-hidden="true" />
              <div className={styles.body}>
                <p className={styles.head}>
                  <strong id={`${id}-name`}>{plan.name}</strong>
                  <strong id={`${id}-price`}>{won(plan.price)}</strong>
                </p>
                {badge ? <p id={`${id}-badge`} className={styles.badge}>{badge}</p> : null}
                <p id={`${id}-who`} className={styles.who}>{whoFor[plan.tier]}</p>
                <ul id={`${id}-contents`} className={styles.contents}>
                  {base ? <li className={styles.base}>{base}</li> : null}
                  {items.map((item) => <li key={item} className={base ? styles.added : undefined}>{item}</li>)}
                </ul>
                {plan.tier === "advanced" ? <SampleButton label="상세내역서 예시 보기" name="detail_record" sample={samples.detail} note="음주운전 과정의 예시예요. 교육 내용은 사건유형마다 달라요." /> : null}
                {plan.tier === "counseling" ? <SampleButton label="의견서 예시 보기" name="counseling_opinion" sample={samples.opinion} note="실제 의견서는 상담 내용에 따라 한 분씩 작성해요." /> : null}
                {plan.tier === "basic" ? (
                  <div aria-live="polite">
                    {tier === "basic" && advanced ? (
                      <div className={styles.upgrade}>
                        <p>{won(advanced.price - plan.price)}을 더하면 추가 교육 {addedCourses(advanced)}개와 상세내역서까지 받을 수 있어요.</p>
                        <button type="button" onClick={() => upgrade(advanced)}>심화로 바꾸기</button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <p className={styles.disclaimer}>과정 선택이 처분이나 판결 결과를 보장하지는 않습니다.</p>
    </div>
  );
}

function SampleButton({ label, name, sample, note }: { label: string; name: string; sample: Sample; note: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  function open() {
    const image = dialog.current?.querySelector("img");
    // The image loads only when the dialog opens.
    if (image && !image.getAttribute("src")) image.src = sample.original;
    dialog.current?.showModal();
    trackEvent("plan_sample_view", { document: name });
  }
  return (
    <>
      <button type="button" className={styles.sampleButton} aria-haspopup="dialog" onClick={open}>{label}</button>
      <dialog ref={dialog} className={`${home.dialog} ${styles.dialog}`} aria-label={`${sample.title} 예시`} onClick={() => dialog.current?.close()}>
        <button type="button" className={home.dialogClose}>닫기</button>
        <p className={styles.dialogNote}>{note}</p>
        <div className={styles.sampleFrame}>
          <img alt={sample.alt} width={sample.width} height={sample.height} />
          <span className={styles.stamp} aria-hidden="true">예시</span>
        </div>
      </dialog>
    </>
  );
}
