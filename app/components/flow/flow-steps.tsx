import styles from "./flow.module.css";

const steps = ["교육 고르기", "로그인", "결제", "수강"];

/** `current`: 0-based. The state is also written for screen readers, not shown by colour alone. */
export default function FlowSteps({ current }: { current: number }) {
  return (
    <ol className={styles.steps} aria-label="진행 단계">
      {steps.map((label, index) => (
        <li key={label} data-state={index < current ? "done" : index === current ? "now" : "next"} aria-current={index === current ? "step" : undefined}>
          <span aria-hidden="true">{index < current ? <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8.5l3.2 3.2L13 5" /></svg> : index + 1}</span>
          {label}
          {index < current ? <span className={styles.srOnly}> 끝남</span> : null}
        </li>
      ))}
    </ol>
  );
}
