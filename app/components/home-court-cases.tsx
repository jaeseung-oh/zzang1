import { courtCases, pressReports } from "@/lib/course/court-recognition";
import styles from "./home-court-cases.module.css";

// A div, not a section: globals.css forces padding and background on sections inside .home-reskin.
export default function HomeCourtCases() {
  return (
    <div role="region" aria-labelledby="home-court-cases" className={styles.band}>
      <div className={styles.inner}>
        <h2 id="home-court-cases" className={styles.title}>재범방지교육이 쓸모가 있을까요?</h2>
        <p className={styles.lead}>법원은 스스로 교육을 이수한 점을 <strong>피고인에게 유리한 사정</strong>으로 판결문에 적고 있습니다.</p>
        <ul className={styles.cases}>
          {courtCases.map((item) => (
            <li key={item.caseNumber} className={styles.case}>
              <span className={styles.topic}>{item.topic}</span>
              <q className={styles.quote}>{item.quote}</q>
              <div className={styles.source}>
                <strong className={styles.number}>{item.caseNumber}</strong>
                <span>{item.court} · <span className={styles.date}>{item.date} 선고</span></span>
              </div>
              <span className={styles.result}>{item.result}</span>
            </li>
          ))}
        </ul>
        <h3 className={styles.pressTitle}>언론에 보도된 판결</h3>
        <ul className={styles.press}>
          {pressReports.map((item) => (
            <li key={item.outlet} className={styles.report}>
              <span className={styles.outlet}>{item.outlet} <span>{item.date}</span></span>
              <q className={styles.pressQuote}>{item.quote}</q>
              <span className={styles.pressResult}>{item.court} · {item.result}</span>
            </li>
          ))}
        </ul>
        <p className={styles.note}>공개된 판결과 보도에서 교육 이수를 언급한 부분을 옮겼습니다. 본 센터 수강생의 사건은 아니며, 형은 재판부가 사건의 여러 사정을 함께 살펴 정합니다.</p>
      </div>
    </div>
  );
}
