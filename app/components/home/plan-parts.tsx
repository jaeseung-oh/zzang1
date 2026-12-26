import type { ReactNode } from "react";
import type { HomePickPlan, HomePlanTier } from "@/lib/course/home-picker-types";
import styles from "./home.module.css";

// Shared by the home page picker and the course pages, so both show the same plans, prices and materials.
export const won = (value: number) => value.toLocaleString("ko-KR") + "원";

// Kept in this tab only: the case type can be sensitive, so it is not put in the address, in
// localStorage or in any analytics event. A new window starts empty.
const STORAGE_KEY = "resetedu:home-pick";
export function readPick(): { courseId: string; tier: HomePlanTier | "" } {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || "{}");
    return { courseId: String(saved.courseId || ""), tier: saved.tier || "" };
  } catch {
    return { courseId: "", tier: "" };
  }
}
export function savePick(courseId: string, tier: HomePlanTier | "") {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ courseId, tier }));
  } catch {
    // Without storage the choice still works, it is only not restored on return.
  }
}

export function PlanOptions({ plans, tier, onChoose, describe }: { plans: HomePickPlan[]; tier: string; onChoose: (tier: HomePlanTier) => void; describe?: (plan: HomePickPlan) => string }) {
  return (
    <div className={styles.planList}>
      {plans.map((item) => (
        <label key={item.tier} className={styles.planOption}>
          <input type="radio" name="home-pick-plan" value={item.tier} checked={tier === item.tier} onChange={() => onChoose(item.tier)} />
          <span className={styles.planBody}>
            <span className={styles.planHead}><strong>{item.name}</strong> <strong>{won(item.price)}</strong></span>
            <span className={styles.planSummary}>{describe ? describe(item) : item.summary}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

export function PlanMaterials({ plan, empty }: { plan?: HomePickPlan; empty: string }) {
  return (
    <>
      <h4 className={styles.materialsTitle}>받는 자료</h4>
      {plan ? (
        <ul className={styles.materials}>
          {plan.materials.map((item) => (
            <li key={item.label}><span>{item.label}</span>{item.written ? <span className={styles.writtenTag}>작성자료</span> : null}</li>
          ))}
        </ul>
      ) : (
        <p className={styles.materialsEmpty}>{empty}</p>
      )}
      {plan ? <p className={styles.note}>작성자료는 예시문을 참고해 본인이 직접 쓰는 서류예요.</p> : null}
      {plan?.tier === "counseling" ? <p className={styles.note}>상담의견서와 기관탄원서는 상담과 검토가 끝난 뒤 받습니다.</p> : null}
    </>
  );
}

export function PlanTotal({ plan, action }: { plan?: HomePickPlan; action: ReactNode }) {
  return (
    <>
      <p className={styles.total} aria-live="polite"><span>결제 금액</span> <strong>{plan ? won(plan.price) : "-"}</strong></p>
      {action}
      <p className={styles.payNote}>로그인 후 결제합니다. 고른 내용은 그대로 남아요. 카드, 무통장 입금, 계좌이체를 쓸 수 있어요.</p>
    </>
  );
}
