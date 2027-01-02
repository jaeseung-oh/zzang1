import type { Metadata } from "next";
import Link from "next/link";
import HomeColumnGuide from "@/app/components/columns/home-column-guide";
import { CourseRecommendation, IntentBanner } from "@/app/components/conversion-tools";
import FaqAccordion from "@/app/components/faq-accordion";
import HomeCourtCases from "@/app/components/home/home-court-cases";
import HomeCourseSearch from "@/app/components/home/home-course-search";
import HomePicker from "@/app/components/home/home-picker";
import HomeReviewCards from "@/app/components/home/home-review-cards";
import SampleImage, { type Sample } from "@/app/components/home/sample-image";
import styles from "@/app/components/home/home.module.css";
import { APPLICATION_PRICES, formatApplicationKrw, prisonEducationProducts } from "@/lib/course/application-products";
import { homeCourseRank } from "@/lib/course/home-course-order";
import { homePickCourses } from "@/lib/course/home-picker";
import { platformCourseCategories } from "@/lib/course/platform-courses";
import { HOME_FAQ_PRIMARY_COUNT, HOME_FAQ_SUBTITLE, HOME_FAQ_TITLE, homeFaqs } from "@/lib/faq/faq-content";
import { getHomeReviews } from "@/lib/reviews/home-reviews";
import { shareImage } from "@/lib/seo/share-image";
import { siteInfo } from "@/lib/site-info";

const homeTitle = "온라인 재범방지교육·양형자료 준비 | 리셋 재범방지교육센터";
const homeDescription =
  `${platformCourseCategories.length}개 사건유형별 온라인 재범방지교육·양형자료 준비. 기본과정 ${formatApplicationKrw(APPLICATION_PRICES.PREVENTION_BASIC)}부터, 약 1시간 이내 수강 및 이수 후 수료증 즉시 발급.`;

export const metadata: Metadata = {
  title: { absolute: homeTitle },
  description: homeDescription,
  alternates: { canonical: "/", types: { "application/rss+xml": "/rss.xml" } },
  openGraph: {
    title: homeTitle,
    description: homeDescription,
    url: "https://resetedu.kr/",
    siteName: "리셋 재범방지교육센터",
    locale: "ko_KR",
    type: "website",
    images: [shareImage],
  },
  twitter: { card: "summary_large_image", title: homeTitle, description: homeDescription, images: [shareImage] },
};

// 화면에 표시되는 기관명·주소·연락처와 같은 사실만 넣는다(docs/seo/SEO_GUIDE.md).
const organizationJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": "https://resetedu.kr/#organization",
    name: "리셋 재범방지교육센터",
    alternateName: "리셋재범방지교육센터",
    legalName: siteInfo.businessName,
    url: "https://resetedu.kr/",
    logo: "https://resetedu.kr/images/brand/logo-512.png",
    // The centre's own channels, in the form Naver reads (structured-data-channel).
    sameAs: ["https://blog.naver.com/resetedu-"],
    email: siteInfo.supportEmail,
    telephone: siteInfo.supportPhone,
    address: { "@type": "PostalAddress", streetAddress: siteInfo.address, addressCountry: "KR" },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://resetedu.kr/#website",
    name: "리셋 재범방지교육센터",
    alternateName: ["리셋재범방지교육센터", "resetedu.kr"],
    url: "https://resetedu.kr/",
    inLanguage: "ko-KR",
    publisher: { "@id": "https://resetedu.kr/#organization" },
  },
];

// WebP copies made from the originals by scripts/build-home-images.mjs.
const samples = {
  certificate: {
    title: "교육 수료증", src: "/images/home/sample-certificate.webp", original: "/images/수료증 최신샘플.png",
    alt: "교육 수료증 견본. 성명, 생년월일, 교육과정명, 수료조건, 수료일자와 기관 직인이 있는 문서", width: 560, height: 788,
  },
  plan: {
    title: "재발방지계획서", src: "/images/home/sample-prevention-plan.webp", original: "/재발방지계획서 최종.jpg",
    alt: "음주운전 재발방지계획서 견본. 작성자 인적사항과 작성 목적, 중요 작성내용을 적는 서식", width: 560, height: 565,
  },
  action: {
    title: "실천계획서", src: "/images/home/sample-action-plan.webp", original: "/실천계획서 최종.jpg",
    alt: "음주예방실천계획서 견본. 작성 취지와 현재 음주습관 점검 항목을 적는 서식", width: 560, height: 738,
  },
  detail: {
    title: "교육이수 상세내역서", src: "/images/home/sample-detail-record-v2.webp", original: "/images/course-samples/dui-prevention-detail.webp",
    alt: "교육이수 상세내역서 견본. 교육 이수자 정보, 교육과정 정보와 주요 교육내용이 적힌 문서의 첫 장", width: 560, height: 792,
  },
  opinion: {
    title: "심리상담 의견서", src: "/images/home/sample-counseling-opinion.webp", original: "/images/심리상담의견서 샘플.png",
    alt: "심리상담 의견서 예시. 상담일, 피상담자 정보, 상담내용과 상담소견을 적는 문서", width: 497, height: 727,
  },
  workbook: {
    title: "교육 워크북 표지", src: "/images/home/prison-workbook.webp", original: "/images/수감자교육 워크북 표지.png",
    alt: "수용자 교육 워크북 표지. 인지행동치료 기반 변화·재발방지 워크북", width: 482, height: 677,
  },
} satisfies Record<string, Sample>;

const documents: { sample: Sample; description: string; plans: string }[] = [
  { sample: samples.certificate, description: "교육을 끝까지 들은 사실을 증명해요.", plans: "모든 과정" },
  { sample: samples.plan, description: "왜 그랬고 어떻게 막을지 정리해요.", plans: "모든 과정" },
  { sample: samples.action, description: "생활에서 지킬 행동을 구체적으로 적어요.", plans: "모든 과정" },
  { sample: samples.detail, description: "무엇을 배웠는지 항목별로 보여 줘요.", plans: "심화이수과정부터" },
];

// Before and after the education, in the member's own kind of words (drink-driving example).
const changes: { before: string; after: string }[] = [
  { before: "그날은 어쩔 수 없었습니다.", after: "멈출 수 있었던 순간이 있었습니다." },
  { before: "다시는 안 그러겠습니다.", after: "이런 상황이 오면, 이렇게 멈추겠습니다." },
  { before: "의지로 참겠습니다.", after: "술자리에는 차를 두고 가겠습니다." },
];

const steps: { title: string; body: string; note?: string }[] = [
  { title: "교육 고르기", body: "사건과 과정을 골라요." },
  { title: "가입하고 결제", body: "결제하면 바로 들을 수 있어요.", note: "무통장 입금은 입금이 확인된 뒤 수강이 열립니다." },
  { title: "온라인 수강", body: "24시간 언제든 PC와 휴대폰으로 들어요." },
  { title: "수료증 받기", body: "수료하면 바로 인쇄하거나 PDF로 저장해요." },
];

const lowestPrices = Object.fromEntries(homePickCourses.map((course) => [course.id, formatApplicationKrw(Math.min(...course.plans.map((plan) => plan.price)))]));

const [prisonBasic, prisonAdvanced] = prisonEducationProducts;

export default async function HomePage() {
  const reviews = await getHomeReviews();
  const courses = [...platformCourseCategories].sort((a, b) => homeCourseRank(a.id) - homeCourseRank(b.id));
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c") }} />
      <IntentBanner defaultCategoryId="dui" />
      <main className={styles.home}>
        <HomeCourseSearch prices={lowestPrices} />
        <section className={styles.hero} aria-labelledby="home-title">
          <div className={`${styles.inner} ${styles.heroGrid}`}>
            <div>
              <h1 id="home-title">
                <span className={styles.heroFirst}>온라인 재범방지교육 및 양형자료 준비</span>{" "}
                <span className={styles.heroLine}>수료증만 내지 마십시오</span>{" "}
                <span className={`${styles.heroLine} ${styles.heroAccent}`}>변화를 증명하십시오</span>
              </h1>
              <p className={styles.heroText}>
                <span>교육 전과 후, 무엇이 달라졌는지</span>{" "}
                <span className={styles.heroTextStrong}>경찰·공소청·법원에 보여줘야 합니다.</span>{" "}
                <span><span className={styles.part}>교육비용은 저렴하지만,</span>{" "}<span className={styles.part}>변화를 담을 서식까지 드립니다.</span></span>
              </p>
              <div className={styles.heroActions}>
                <a href="#pick" className={styles.yellowButton}><span>내 사건 <span className={styles.wideOnly}>고르고 시작하기</span><span className={styles.narrowOnly}>고르기</span></span></a>
                <CourseRecommendation triggerLabel="나에게 맞는 교육 찾기" className={styles.outlineButton} />
              </div>
              <dl className={styles.heroFacts}>
                <div><dt>교육비</dt><dd>{formatApplicationKrw(APPLICATION_PRICES.PREVENTION_BASIC)}부터</dd></div>
                <div><dt>기본과정</dt><dd>약 1시간 이내</dd></div>
                <div><dt>수료증</dt><dd>수료 즉시</dd></div>
              </dl>
            </div>
            <div className={styles.heroSamples}>
              <SampleImage sample={samples.plan} eager className={styles.heroSampleLeft} />
              <SampleImage sample={samples.detail} eager className={styles.heroSampleRight} />
              <SampleImage sample={samples.certificate} eager priority className={styles.heroSampleCenter} />
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="home-change">
          <div className={styles.inner}>
            <h2 id="home-change" className={`${styles.title} ${styles.changeTitle}`}><span className={styles.line}>교육 전의 말과</span> <span className={styles.line}>교육 후의 말은 달라야 합니다</span></h2>
            <p className={styles.lead}>음주운전 교육 예시</p>
            <ul className={styles.changes}>
              {changes.map((change) => (
                <li key={change.before}>
                  <p className={styles.changeBefore}><span>교육 전</span> {change.before}</p>
                  <p className={styles.changeAfter}><span>교육 후</span> {change.after}</p>
                </li>
              ))}
            </ul>
            <p className={styles.changeClosing}><span className={styles.line}>뭘 써야 할지 몰라도 괜찮습니다.</span> <span className={styles.line}>사건별 예시문과 서식까지 챙겨 드립니다.</span></p>
            <a href="#pick" className={`${styles.yellowButton} ${styles.changeButton}`}>내 사건 고르고 시작하기</a>
          </div>
        </section>

        <HomePicker courses={homePickCourses} samples={{ detail: samples.detail, opinion: samples.opinion }} />

        <HomeCourtCases />

        <section id="prison" className={`${styles.section} ${styles.navy}`} aria-labelledby="home-prison">
          <div className={`${styles.inner} ${styles.prisonGrid}`}>
            <div>
              <h2 id="home-prison" className={styles.title}><span className={styles.line}>구치소·교도소에서도</span> <span className={styles.line}>재범방지교육을 받습니다</span></h2>
              <p className={styles.prisonAccent}>가족 또는 변호사가 신청하면 됩니다.</p>
              <p className={styles.lead}>교재를 받아 직접 공부하고 작성하는 서면교육이에요.</p>
              <dl className={styles.prisonPrices}>
                <div><dt>기본과정</dt><dd>{formatApplicationKrw(prisonBasic.price)}</dd></div>
                <div><dt>심화솔루션과정 <small>기관종합의견서 포함</small></dt><dd>{formatApplicationKrw(prisonAdvanced.price)}</dd></div>
              </dl>
              <div className={styles.buttonRow}>
                <Link href="/prison-education/" className={styles.yellowButton}>수용자 교육 신청하기</Link>
                <a href={siteInfo.supportPhoneHref} className={styles.outlineButton}>전화로 문의하기</a>
              </div>
            </div>
            <div>
              <ul className={styles.prisonSamples}>
                {[samples.workbook, samples.certificate, samples.detail].map((sample) => (
                  <li key={sample.title}><SampleImage sample={sample} /><p>{sample.title}</p></li>
                ))}
              </ul>
              <p className={styles.prisonNote}>재발방지교육 이수증과 재범방지계획서, 서약서, 교육소감문 작성자료도 함께 드려요.</p>
            </div>
          </div>
        </section>

        <section id="docs" className={styles.section} aria-labelledby="home-docs">
          <div className={styles.inner}>
            <h2 id="home-docs" className={styles.title}>교육 수료증과 함께 준비하는 양형자료</h2>
            <p className={styles.lead}>서류의 두께보다 반성의 깊이입니다. 배운 것과 달라진 점을 내 이야기로 보여 주세요.</p>
            <ul className={styles.documents}>
              {documents.map(({ sample, description, plans }) => (
                <li key={sample.title}>
                  <SampleImage sample={sample} />
                  <h3>{sample.title}</h3>
                  <p>{description}</p>
                  <p className={styles.planTag}>{plans}</p>
                </li>
              ))}
            </ul>
            <p className={styles.sectionNote}>견본 이미지입니다. 계획서는 예시문을 참고해 본인 상황에 맞게 직접 작성합니다.</p>
            <Link href="/education-certificates/#materials" className={styles.textLink}>받는 자료 모두 보기</Link>
          </div>
        </section>

        <section id="process" className={`${styles.section} ${styles.pale}`} aria-labelledby="home-process">
          <div className={styles.inner}>
            <h2 id="home-process" className={styles.title}>온라인 교육 이용방법</h2>
            <p className={styles.lead}>집에서 휴대폰으로도 들을 수 있어요.</p>
            <ol className={styles.process}>
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span aria-hidden="true">{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                  {step.note ? <p className={styles.processNote}>{step.note}</p> : null}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="home-reviews">
          <div className={styles.inner}>
            <h2 id="home-reviews" className={styles.title}>수강후기</h2>
            <HomeReviewCards reviews={reviews} />
            <Link href="/reviews/" className={styles.textLink}>수강후기 모두 보기</Link>
          </div>
        </section>

        <HomeColumnGuide />

        <section id="courses" className={styles.section} aria-labelledby="home-courses">
          <div className={styles.inner}>
            <h2 id="home-courses" className={styles.title}>사건유형별 온라인 재범방지교육</h2>
            <p className={styles.lead}>교육마다 배우는 내용과 받는 자료를 자세히 볼 수 있어요.</p>
            <ul className={styles.courseList}>
              {courses.map((course) => <li key={course.id}><Link href={`/courses/${course.slug}/`} prefetch={false}>{course.title}</Link></li>)}
            </ul>
            <Link href="/courses/" className={styles.textLink}>전체 교육과정과 가격 보기</Link>
          </div>
        </section>

        <div className={styles.pale}>
          <div className={`${styles.inner} ${styles.moreGrid}`}>
            <section aria-labelledby="home-more">
              <h2 id="home-more" className={styles.title}>더 필요한 것이 있다면</h2>
              <div className={styles.moreLinks}>
                <Link href="/family-education/"><h3>가족이 함께하고 싶은 분</h3><span>가족교육 알아보기</span></Link>
                <a href={siteInfo.supportPhoneHref}><h3>전화로 물어보고 싶은 분</h3><span>{siteInfo.supportPhone}</span><small>{siteInfo.supportHours}</small></a>
              </div>
            </section>
            <section aria-labelledby="home-faq" className={styles.faq}>
              <h2 id="home-faq" className={styles.title}>{HOME_FAQ_TITLE}</h2>
              <p className={styles.lead}>{HOME_FAQ_SUBTITLE}</p>
              <FaqAccordion items={homeFaqs} primaryCount={HOME_FAQ_PRIMARY_COUNT} />
            </section>
          </div>
        </div>

        <section id="business-inquiry" className={`${styles.section} ${styles.navy} ${styles.closing}`} aria-labelledby="home-closing">
          <div className={styles.inner}>
            <h2 id="home-closing" className={styles.title}>오늘부터 준비할 수 있습니다</h2>
            <div className={styles.buttonRow}>
              <a href="#pick" className={styles.yellowButton}>내 교육 고르기</a>
              <a href={siteInfo.supportPhoneHref} className={styles.outlineButton}>{siteInfo.supportPhone}</a>
            </div>
            <p className={styles.partner}>기관·기업·법무법인의 단체교육과 제휴 문의는 <a href={siteInfo.supportEmailHref}>{siteInfo.supportEmail}</a>로 보내 주세요.</p>
          </div>
        </section>
      </main>
    </>
  );
}
