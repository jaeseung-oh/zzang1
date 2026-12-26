import Link from "next/link";
import type { CourseCategory } from "@/lib/course/platform-courses";
import { getCompletionDetailHeadings } from "@/lib/course/relapse-prevention-content";
import styles from "@/app/components/home/home.module.css";
import page from "@/app/components/course-detail.module.css";

// Course-page section for the 이수증 search intent, built from the
// course's own 재범방지 교육 이수 상세 내역서 (lib/course/completion-detail-content.ts) and the documents
// the site actually issues (getCourseDocuments in lib/course/course-page-content.ts, SEO_GUIDE.md section 2):
// no exam, no 시험평가결과서, and 이수증 means the 심화이수과정's 인지행동기반 재발방지교육 이수증.

export function CourseCompletionProofSection({ course }: { course: CourseCategory }) {
  const { basic, advanced } = getCompletionDetailHeadings(course.slug);
  const isCompliance = course.id === "legal-compliance-awareness";
  const rows: [string, string, string][] = [
    [course.certificateTitle, "신청한 과정의 모든 강의를 수강해 교육을 이수한 사실", "모든 과정(기본 수료·심화이수·심리상담 종합)"],
    ["인지행동기반 재발방지교육 이수증", "생각·감정·행동의 연결(ABC 모형)과 STOP 행동중단 등 인지행동기반 재발방지교육을 이수한 사실", "심화이수과정·심리상담 종합과정"],
    ...(isCompliance
      ? []
      : [["준법의식 교육 수료증", "법규 준수와 책임 있는 의사결정에 관한 준법의식 교육을 이수한 사실", "심화이수과정·심리상담 종합과정"] as [string, string, string]]),
    ["교육이수 상세내역서", "수료조건(수강한 강의 수), 수료일자와 장별 학습내용", "심화이수과정·심리상담 종합과정"],
  ];
  return (
    <section id="course-completion-proof" className={`${styles.section} ${styles.pale}`} aria-labelledby="course-completion-proof-title">
      <div className={styles.inner}>
        <h2 id="course-completion-proof-title" className={styles.title}>{course.shortTitle} 교육 <span className={styles.nowrap}>이수증·이수</span> 증빙서류 안내</h2>
        <p className={styles.lead}>
          ‘이수증’이라는 이름으로 찾으셨다면 실제 발급되는 서류 이름을 먼저 확인하세요. {course.title}의 교육 이수 사실은 신청한 과정에 따라 아래 서류로 증명합니다. 기본 수료과정에서는 {course.certificateTitle}이 이수 사실을 증명하고, 별도의 이수증이 필요하면 심화이수과정을 선택합니다.
        </p>
        <table className={page.proof}>
          <caption className="sr-only">{course.title} 교육 이수 증빙서류와 제공 과정</caption>
          <thead>
            <tr><th scope="col">발급서류</th><th scope="col">증명하는 내용</th><th scope="col">제공 과정</th></tr>
          </thead>
          <tbody>
            {rows.map(([title, proves, plans]) => (
              <tr key={title}><th scope="row">{title}</th><td>{proves}</td><td>{plans}</td></tr>
            ))}
          </tbody>
        </table>
        {basic.length ? (
          <details className={`${styles.more} ${page.moreLeft}`}>
            <summary>상세내역서에 적히는 학습내용 보기</summary>
            <div className={page.learning}>
              <section>
                <h3>교육이수 상세내역서에 기재되는 {course.shortTitle} 학습내용</h3>
                <ol>{basic.map((item) => <li key={item}>{item}</li>)}</ol>
              </section>
              {advanced.length ? (
                <section>
                  <h3>심화이수과정 추가 학습</h3>
                  <ul>{advanced.map((item) => <li key={item}>{item}</li>)}</ul>
                </section>
              ) : null}
            </div>
          </details>
        ) : null}
        <ul className={page.proofList}>
          <li>별도 시험은 없습니다. 수료 기준은 강의 수강 완료이며 시험평가결과서는 발급하지 않습니다.</li>
          <li>이수증과 상세내역서도 수료요건을 충족하면 내 강의실에서 바로 인쇄하거나 PDF로 저장할 수 있으며, 발급번호로 진위를 확인할 수 있습니다.</li>
          <li>민간 교육기관의 교육 이수 확인서류이며 법원의 수강명령·이수명령을 대신하지 않습니다. 제출한 자료의 반영 여부는 수사기관과 법원이 판단합니다.</li>
        </ul>
        <Link href="/education-certificates/" className={styles.textLink}>교육과정별 수료증·이수증 발급서류 전체 안내</Link>
      </div>
    </section>
  );
}
