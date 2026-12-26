import Link from "next/link";
import { columnHref, columnsPath } from "@/lib/columns/catalog";
import { columnThumb, getHomeColumns } from "@/lib/columns/home-picks";
import { ColumnLink } from "./column-events";
import styles from "./home-column-guide.module.css";

// A div, not a section: globals.css gives every section inside .home-reskin a forced
// white background and padding.
export default async function HomeColumnGuide() {
  const columns = await getHomeColumns();
  if (!columns.length) return null;
  return (
    <div role="region" aria-labelledby="home-column-guide" className={styles.band}>
      <div className={styles.inner}>
        <div>
          <h2 id="home-column-guide" className={styles.title}>
            <span>무엇부터 준비할지</span> <span className={styles.titleAccent}>막막하다면 읽어 보세요</span>
          </h2>
          <p className={styles.lead}>재발방지계획서 쓰는 법부터 양형자료 종류, 수료증 제출 전 확인할 것까지 정리했습니다.</p>
          <Link href={columnsPath} className={styles.button}>칼럼 모두 보기</Link>
        </div>
        <ul className={styles.list}>
          {columns.map(({ column, label }) => (
            <li key={column.slug} className={styles.item}>
              <ColumnLink href={columnHref(column.slug)} event="column_click" slug={column.slug} className={styles.row}>
                <img src={columnThumb(column.cover)} alt="" width={320} height={180} loading="lazy" className={styles.thumb} />
                <div className={styles.text}>
                  <span className={styles.label}>{label}</span>
                  <h3 className={styles.columnTitle}>{column.title}</h3>
                </div>
                <svg className={styles.arrow} viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
              </ColumnLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
