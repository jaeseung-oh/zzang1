import Link from "next/link";
import FaqAccordion from "@/app/components/faq-accordion";
import CourseViewEvent from "@/app/components/analytics/course-view-event";
import { CourseCompletionProofSection } from "@/app/components/course-intent-sections";
import CoursePlanPicker from "@/app/components/course-plan-picker";
import SampleImage, { type Sample } from "@/app/components/home/sample-image";
import styles from "@/app/components/home/home.module.css";
import page from "@/app/components/course-detail.module.css";
import { commonCourseFaqs, getCourseFaqs } from "@/lib/faq/faq-content";
import { getCourseAudienceType, getCourseDocuments, getCourseIntent, getRelatedCourses, type CourseDocument } from "@/lib/course/course-page-content";
import { homePickCourses } from "@/lib/course/home-picker";
import { getPlatformCourseProducts, hasCourseSpecificLearning, type CourseCategory } from "@/lib/course/platform-courses";
import { getCourseLessonTopics } from "@/lib/course/public-curriculum";
import { courseCaseLabel, drivingCourseSlugs } from "@/lib/seo/course-seo";

// Every sample is this course's own document, taken from the real document pages (scripts/build-course-images.mjs).
const originalCertificates: Record<string, string> = {
  "dui-prevention": encodeURI("/images/수료증 최신샘플.png"),
  "legal-compliance-awareness": encodeURI("/images/준법의식교육수료증.png"),
};

function getSamples(course: CourseCategory, written: CourseDocument[]) {
  const file = (name: string) => `/images/course-samples/${course.slug}-${name}.webp`;
  const sample = (name: string, title: string, original = file(name)): Sample => ({ title, src: file(name), original, alt: `${title} 견본`, width: 720, height: 1018 });
  const certificate: Sample = {
    ...sample("certificate", course.certificateTitle, originalCertificates[course.slug] ?? `/images/certificate-samples/${course.slug}.png`),
    width: 480,
    height: 691,
  };
  return {
    certificate,
    list: [
      { sample: certificate, title: "교육 수료증", description: "교육을 모두 들으면 바로 나옵니다.", tag: "모든 과정" },
      { sample: sample("plan", `${course.shortTitle} 재발방지계획서`), title: written[0].title, description: "같은 일을 반복하지 않을 계획을 직접 씁니다.", tag: "모든 과정, 작성자료" },
      { sample: sample("action", `${course.shortTitle} 실천계획서`), title: written[1].title, description: "생활에서 지킬 행동을 직접 씁니다.", tag: "모든 과정, 작성자료" },
      { sample: sample("detail", `${course.title} 교육이수 상세내역서`), title: "교육이수 상세내역서", description: "무엇을 배웠는지 자세히 적혀 나옵니다.", tag: "심화 이상" },
    ],
  };
}

// Certificate issuance guide shown on every course page. Every line restates how the site
// actually issues documents: lesson completion at 80% watched (lib/course/progress-service.ts),
// the fields printed by app/certificate/certificate-paper.tsx, issue-number lookup at
// /verify-document/, and the per-plan documents. The certificate has no scan code.
function CourseCertificateGuide({ course, advancedDocuments }: { course: CourseCategory; advancedDocuments: CourseDocument[] }) {
  const caseLabel = courseCaseLabel[course.slug];
  const intro = caseLabel
    ? `${course.title}은 ${caseLabel} 사건 당사자가 온라인으로 수강하는 재범방지교육입니다. 신청한 과정의 강의를 모두 수강해 수료요건을 충족하면 ${course.certificateTitle}이 발급됩니다.`
    : `${course.title}은 형사사건 이후 법규 준수 태도를 점검하려는 분이 온라인으로 수강하는 교육입니다. 신청한 과정의 강의를 모두 수강해 수료요건을 충족하면 ${course.certificateTitle}이 발급됩니다.`;
  const rows: [string, string][] = [
    ["발급 대상", `${course.title} 과정(기본·심화·심리상담 종합)을 신청하고 직접 수강한 본인. 교육에 참여하지 않고 수료증만 발급받을 수는 없습니다.`],
    ["수료요건", "신청한 과정의 모든 강의를 수강해야 합니다. 각 강의는 영상의 80% 이상을 시청하면 완료로 기록됩니다."],
    ["발급 시점", "수료요건을 충족하는 즉시 발급됩니다(별도 심사·대기 없음). 기본 수료과정은 약 1시간 이내에 수강할 수 있습니다."],
    ["발급·출력 방법", "로그인 후 내 강의실에서 수료증을 열어 바로 인쇄하거나 PDF로 저장합니다. 필요할 때 다시 출력할 수 있습니다."],
    ["발급 기관", "심리상담사 1급이 운영하는 리셋 재범방지교육센터가 발급합니다."],
    ["수료증 기재 항목", "발급번호, 성명, 생년월일, 교육과정명, 수료조건(전체 교육과정 수강 완료), 수료일자, 발급일, 발급기관명과 직인"],
    ["발급번호·진위확인", "수료증마다 고유 발급번호가 기재됩니다. 제출받은 기관이나 변호인이 발급문서 진위확인 페이지에 발급번호를 입력해 실제 발급 기록을 확인할 수 있습니다."],
    ["과정별 제공 증빙", `기본 수료과정은 수료증과 재발방지계획서·실천계획서·서약서, 심화이수과정은 여기에 ${advancedDocuments.map((item) => item.title).join("·")}가 추가됩니다. 심리상담 종합과정의 상담의견서·기관탄원서는 실제 상담과 검토를 거친 뒤 작성됩니다.`],
    ["제출 시 참고", `민간 교육기관이 발급하는 교육 수료증입니다. 법원의 수강명령·이수명령이나 조건부 기소유예 지정 교육${drivingCourseSlugs.has(course.slug) ? ", 도로교통공단의 법정 교통안전교육" : ""}을 대신하지 않으며, 제출한 자료의 반영 여부는 수사기관과 법원이 판단합니다.`],
  ];
  return (
    <section id="course-certificate" className={styles.section} aria-labelledby="course-certificate-title">
      <div className={styles.inner}>
        <h2 id="course-certificate-title" className={styles.title}>{course.title} 수료증 발급 안내</h2>
        <p className={styles.lead}>{intro}</p>
        <dl className={page.facts}>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value}
                {label === "발급번호·진위확인" ? <> <Link href="/verify-document/">발급문서 진위확인</Link></> : null}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export type CourseRelatedColumn = { href: string; title: string; summary: string };

export default function CourseDetailRedesign({ course, relatedColumns = [] }: { course: CourseCategory; relatedColumns?: CourseRelatedColumn[] }) {
  const lessonTopics = hasCourseSpecificLearning(course) ? [] : getCourseLessonTopics(course.slug);
  const intent = getCourseIntent(course);
  const documents = getCourseDocuments(course);
  const samples = getSamples(course, documents.basic.slice(1));
  const courseFaqItems = getCourseFaqs(course.slug);
  const { plans } = homePickCourses.find((item) => item.id === course.id)!;
  const family = getPlatformCourseProducts(course).find((product) => product.planId === "family-counseling");
  const documentGroups: { title: string; note: string; items: CourseDocument[] }[] = [
    { title: "기본 수료과정", note: "계획서와 서약서는 제공되는 예시문을 참고해 본인 상황에 맞게 작성합니다.", items: documents.basic },
    { title: "심화이수과정에서 더 받는 서류", note: "기본 수료과정 서류를 모두 포함합니다.", items: documents.advanced },
    { title: "심리상담 종합과정에서 더 받는 서류", note: "심화이수과정 서류를 모두 포함합니다. 상담의견서와 기관탄원서는 서면 또는 유선 상담과 검토가 끝난 뒤 드리며 결제 즉시 나오지 않습니다.", items: documents.counseling },
  ];
  return (
    <main className={styles.home}>
      <CourseViewEvent courseId={course.id} courseName={course.title} />
      <nav className={`${styles.inner} ${page.breadcrumb}`} aria-label="현재 위치">
        <ol>
          <li><Link href="/">홈</Link></li>
          <li><Link href="/courses/">교육과정</Link></li>
          <li aria-current="page">{course.title}</li>
        </ol>
      </nav>

      <section className={`${styles.hero} ${page.hero}`} data-course-hero>
        <div className={`${styles.inner} ${page.heroGrid}`}>
          <div>
            <h1>{course.title} 온라인 과정</h1>
            <p className={styles.heroText}>
              <span className={styles.line}>경찰 조사나 재판 전에 준비하세요.</span>
              <span className={styles.line}>집에서 듣고 수료증을 바로 뽑을 수 있습니다.</span>
            </p>
            <dl className={styles.heroFacts}>
              <div><dt>교육비</dt><dd>{Math.min(...plans.map((plan) => plan.price)).toLocaleString("ko-KR")}원부터</dd></div>
              <div><dt>기본과정</dt><dd>약 1시간 이내</dd></div>
              <div><dt>수료증</dt><dd>수료 즉시</dd></div>
            </dl>
            <div className={styles.heroActions}>
              <a href="#plan" className={styles.yellowButton}>지금 신청하기</a>
              <a href="#docs" className={styles.outlineButton}>받는 서류 보기</a>
            </div>
          </div>
          <SampleImage sample={samples.certificate} eager priority className={page.heroSample} />
        </div>
      </section>

      <CoursePlanPicker
        courseId={course.id}
        title={course.title}
        plans={plans}
        family={family ? { price: family.price, href: `/checkout/order/?${new URLSearchParams({ categoryId: course.id, productId: family.id })}` } : undefined}
      />

      <section id="docs" className={styles.section} aria-labelledby="course-documents-title">
        <span id="course-documents" className={page.anchor} />
        <div className={styles.inner}>
          <h2 id="course-documents-title" className={styles.title}>{course.title}으로 받는 양형자료</h2>
          <p className={styles.lead}>견본을 누르면 크게 볼 수 있어요. ‘작성자료’는 본인이 직접 쓰는 서류예요.</p>
          <ul className={styles.documents}>
            {samples.list.map(({ sample, title, description, tag }) => (
              <li key={title}>
                <SampleImage sample={sample} />
                <h3>{title}</h3>
                <p>{description}</p>
                <p className={styles.planTag}>{tag}</p>
              </li>
            ))}
          </ul>
          <details className={`${styles.more} ${page.moreLeft}`}>
            <summary>과정별로 받는 서류 모두 보기</summary>
            <div className={page.documentGroups}>
              {documentGroups.map((group) => (
                <section key={group.title}>
                  <h3>{group.title}</h3>
                  <p>{group.note}</p>
                  <dl>
                    {group.items.map((item) => <div key={item.title}><dt>{item.title}</dt><dd>{item.description}</dd></div>)}
                  </dl>
                </section>
              ))}
            </div>
          </details>
          <p className={styles.sectionNote}>
            서류의 개수보다 실제로 배우고 실천한 내용이 중요합니다. <Link href="/education-certificates/">과정별 수료증과 이수증 전체 안내</Link>
          </p>
        </div>
      </section>

      <section className={`${styles.section} ${styles.pale}`} aria-labelledby="course-curriculum">
        <div className={styles.inner}>
          <h2 id="course-curriculum" className={styles.title}>{course.title} 주요 학습내용</h2>
          <p className={styles.lead}>{course.summary}</p>
          <div className={page.learning}>
            {hasCourseSpecificLearning(course) ? (
              <>
                <section>
                  <h3>학습 순서와 실천방법</h3>
                  <ol>{course.learningPoints.map((item) => <li key={item}>{item}</li>)}</ol>
                </section>
                <section>
                  <h3>{course.shortTitle} 재범 위험요인 점검</h3>
                  <ul>{course.whyNeeded.map((item) => <li key={item}>{item}</li>)}</ul>
                </section>
              </>
            ) : lessonTopics.length ? (
              <section>
                <h3>{course.shortTitle} 교육 주제</h3>
                <ol>{lessonTopics.map((item) => <li key={item}>{item}</li>)}</ol>
              </section>
            ) : null}
            <section>
              <h3>계획서에 쓸 내용</h3>
              <ul>{intent.actions.split(/, /).map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
            <section>
              <h3>이런 분들이 신청합니다</h3>
              <p>{intent.headline}</p>
              <ul>
                <li>{getCourseAudienceType(course)} 사건으로 경찰·검찰 조사나 재판을 앞두고 양형자료를 준비하는 분</li>
                <li>교육 수료증 외에도 추가 교육이수증이나 상담의견서 등 필요한 양형자료를 과정별로 선택해 준비하려는 분</li>
              </ul>
            </section>
          </div>
          <h3 className={page.subTitle}>수료증 받기까지 4단계</h3>
          <ol className={styles.process}>
            {[
              ["과정 고르고 결제", "가입하고 결제하면 바로 들을 수 있어요."],
              ["강의 듣기", "강의마다 영상의 80% 이상을 보면 완료로 기록돼요."],
              ["서류 쓰기", "계획서와 서약서는 예시문을 보며 직접 써요."],
              ["수료증 뽑기", "강의를 모두 들으면 바로 인쇄하거나 PDF로 저장해요."],
            ].map(([title, description], index) => (
              <li key={title}><span aria-hidden="true">{index + 1}</span><h4>{title}</h4><p>{description}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <CourseCertificateGuide course={course} advancedDocuments={documents.advanced} />
      <CourseCompletionProofSection course={course} />

      <section className={styles.section} aria-labelledby="course-faq">
        <div className={`${styles.inner} ${page.faqGrid}`}>
          <div className={styles.faq}>
            <h2 id="course-faq" className={`${styles.title} ${page.faqTitle}`}>{course.title} 자주 묻는 질문</h2>
            <FaqAccordion items={[...courseFaqItems, ...commonCourseFaqs]} primaryCount={courseFaqItems.length || undefined} moreLabel="과정 공통 질문 더 보기" />
          </div>
          <nav aria-labelledby="course-related">
            <h2 id="course-related" className={styles.title}>함께 보면 좋은 안내</h2>
            <ul className={page.related}>
              {getRelatedCourses(course.slug).map((item) => <li key={item.slug}><Link href={`/courses/${item.slug}/`}>{item.title}</Link></li>)}
              {relatedColumns.map((item) => <li key={item.href}><Link href={item.href}>{item.title}</Link></li>)}
              <li><Link href="/courses/">다른 사건 교육 모두 보기</Link></li>
            </ul>
          </nav>
        </div>
      </section>
    </main>
  );
}
