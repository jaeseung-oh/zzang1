import { courtCases, homeCourtCaseNumbers, pressReports } from "@/lib/course/court-recognition";
import styles from "./home.module.css";

export default function HomeCourtCases() {
  const first = homeCourtCaseNumbers.flatMap((number) => courtCases.find((item) => item.caseNumber === number) ?? []);
  const rest = courtCases.filter((item) => !homeCourtCaseNumbers.includes(item.caseNumber));
  return (
    <section className={styles.section} aria-labelledby="home-court-cases">
      <div className={styles.inner}>
        <h2 id="home-court-cases" className={styles.title}>교육받은 노력을 판결문에 적은 사례</h2>
        <p className={styles.lead}>스스로 교육을 이수한 점을 유리한 사정으로 적은 판결 사례입니다.</p>
        {/* No sentence on these cards: it could read as if the education caused the outcome. */}
        <ul className={styles.cases}>
          {first.map((item) => (
            <li key={item.caseNumber}>
              <h3>{item.topic}</h3>
              <q>{item.quote}</q>
              <p><strong>{item.caseNumber}</strong><br />{item.court} · <span className={styles.nowrap}>{item.date} 선고</span></p>
            </li>
          ))}
        </ul>
        <details className={styles.more}>
          <summary>사례 더 보기</summary>
          <ul className={styles.cases}>
            {rest.map((item) => (
              <li key={item.caseNumber}>
                <h3>{item.topic}</h3>
                <q>{item.quote}</q>
                <p><strong>{item.caseNumber}</strong><br />{item.court} · <span className={styles.nowrap}>{item.date} 선고</span><br />{item.result}</p>
              </li>
            ))}
            {pressReports.map((item) => (
              <li key={item.outlet}>
                <h3>언론 보도 · {item.outlet}</h3>
                <q>{item.quote}</q>
                <p>{item.date} 보도<br />{item.court} · {item.result}</p>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}
