import type { Metadata } from "next";
import Link from "next/link";
import { platformCourseCategories } from "@/lib/course/platform-courses";
import { homeCourseRank } from "@/lib/course/home-course-order";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { siteOrigin } from "@/lib/seo/public-pages";

// Public guide to every document the online courses issue, for people who search 수료증·이수증.
// Facts come from the issuing code and the product lists, not from marketing copy:
// - completion: every lesson of the plan watched (80% of each video, lib/course/progress-service.ts);
// - document names: app/certificate/page.tsx (수료증, 인지행동기반 재발방지교육 이수증, 교육이수 상세내역서);
// - plan contents: lib/course/application-products.ts; issue-number lookup: /verify-document/.
// There is no exam, no 시험평가결과서 and no scan code on the certificate (docs/seo/SEO_GUIDE.md section 2).
const title = "재범방지교육 수료증·이수증 발급 안내 | 리셋 재범방지교육센터";
const description = "수료증 발급 기준과 시점, 이수증·교육이수 상세내역서의 차이, 과정별 발급서류와 발급번호 진위확인 방법을 안내합니다.";
const path = "/education-certificates/";

export const metadata: Metadata = pageMetadata({ title, description, path, absolute: true });

const planDocuments = [
  {
    plan: "기본 수료과정",
    documents: ["사건유형별 재범방지교육 수료증", "재발방지계획서", "실천계획서", "서약서"],
    note: "수료증은 교육 이수 후 발급되고, 계획서와 서약서는 예시문을 참고해 본인 상황에 맞게 작성합니다.",
  },
  {
    plan: "심화이수과정",
    documents: ["기본 수료과정 서류 전체", "인지행동기반 재발방지교육 이수증", "준법의식 교육 수료증", "교육이수 상세내역서", "반성문 자기점검 및 작성 참고자료", "교육소감문"],
    note: "준법의식 교육 과정을 신청한 경우에는 준법의식 교육 수료증이 기본 수료증과 같으므로 따로 추가되지 않습니다.",
  },
  {
    plan: "심리상담 종합과정",
    documents: ["심화이수과정 서류 전체", "재범방지 실천·성찰 일일기록지", "맞춤형 심리상담의견서", "기관탄원서"],
    note: "상담의견서와 기관탄원서는 서면 또는 유선 심리상담을 실제로 진행하고 검토를 마친 뒤 작성됩니다.",
  },
] as const;

const searchNames = [
  ["○○수료증, ○○교육수료증, ○○재범방지교육수료증", "사건유형별 재범방지교육 수료증 (예: 음주운전 재범방지교육 수료증)", "모든 과정"],
  ["○○이수증, ○○교육이수증, ○○재범방지교육이수증", "인지행동기반 재발방지교육 이수증", "심화이수과정·심리상담 종합과정"],
  ["교육이수확인서, 교육 이수내역", "교육이수 상세내역서 (수강 강의 수와 장별 학습내용 기재)", "심화이수과정·심리상담 종합과정"],
  ["○○재발방지교육수료증, ○○재발방지교육이수증", "재발방지교육 과정(도박중독·숙취운전·학교폭력·가정폭력)의 수료증, 그리고 심화이수과정의 인지행동기반 재발방지교육 이수증", "과정에 따라 다름"],
] as const;

const certificateFacts = [
  ["수료요건", "신청한 과정의 모든 강의를 수강해야 합니다. 각 강의는 영상의 80% 이상을 시청하면 완료로 기록됩니다. 별도 시험은 없으며 시험평가결과서는 발급하지 않습니다."],
  ["발급 시점", "수료요건을 충족하는 즉시 발급됩니다. 별도 심사나 대기 기간이 없습니다. 기본 수료과정은 약 1시간 이내에 수강할 수 있습니다."],
  ["발급·출력", "로그인 후 내 강의실에서 서류를 열어 인쇄하거나 PDF로 저장합니다. 필요할 때 다시 출력할 수 있습니다."],
  ["기재 항목", "발급번호, 성명, 생년월일, 교육과정명, 수료조건, 수료일자, 발급일, 발급기관명과 직인이 기재됩니다."],
  ["발급번호·진위확인", "서류마다 고유 발급번호가 기재됩니다. 서류를 제출받은 기관이나 변호인이 발급문서 진위확인 페이지에서 발급번호로 실제 발급 기록을 확인할 수 있습니다."],
  ["발급기관", "리셋재범방지교육센터(운영: 보듬심리상담센터)가 발급하는 민간 교육기관의 교육 이수 확인서류입니다."],
] as const;

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "홈", item: siteOrigin + "/" },
    { "@type": "ListItem", position: 2, name: "재범방지교육 수료증·이수증 발급 안내", item: siteOrigin + path },
  ],
};

export default function EducationCertificatesPage() {
  const courses = [...platformCourseCategories].sort((a, b) => homeCourseRank(a.id) - homeCourseRank(b.id));
  return (
    <main className="min-h-screen bg-white text-[#102A43]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="bg-[#F5F8FC] px-5 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto grid max-w-[1120px] gap-8 lg:grid-cols-[1.2fr_.8fr] lg:items-center">
          <div>
            <p className="text-xs font-black tracking-[.12em] text-[#176B68]">CERTIFICATE &amp; PROOF OF COMPLETION</p>
            <h1 className="mt-4 break-keep text-[29px] font-black leading-[1.27] tracking-[-.035em] sm:text-[40px]">
              재범방지교육 수료증·이수증 발급 안내
            </h1>
            <p className="mt-5 max-w-3xl break-keep text-[15px] leading-7 text-[#334155] sm:text-base">
              리셋재범방지교육센터의 사건유형별 온라인 재범방지교육을 마치면 실제 수강 기록을 바탕으로 교육 수료증이 발급됩니다. 심화이수과정은 인지행동기반 재발방지교육 이수증과 교육이수 상세내역서를 더합니다. 검색할 때 쓰는 ‘수료증’, ‘이수증’이 실제로 어떤 서류인지, 언제 어떻게 발급되는지, 진위는 어떻게 확인하는지 정리했습니다.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <a href="#course-certificates" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#164E7A] px-5 font-black !text-white">
                사건유형별 수료증 안내 보기
              </a>
              <Link href="/verify-document/" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#164E7A] px-5 font-black !text-[#164E7A]">
                발급문서 진위확인
              </Link>
            </div>
          </div>
          <figure className="mx-auto w-full max-w-[260px]">
            <img
              src="/images/%EC%88%98%EB%A3%8C%EC%A6%9D%20%EC%B5%9C%EC%8B%A0%EC%83%98%ED%94%8C.png"
              alt="음주운전 재범방지교육 수료증 견본"
              width={713}
              height={1027}
              className="h-auto w-full rounded-xl border border-slate-200 bg-white p-2"
            />
            <figcaption className="mt-2 break-keep text-center text-[12px] leading-5 text-[#64748B]">
              수료증 견본. 발급번호·성명·날짜는 실제 발급 시 자동으로 기재됩니다.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="px-5 py-10 sm:px-6 sm:py-14" aria-labelledby="certificate-facts">
        <div className="mx-auto max-w-[1120px]">
          <h2 id="certificate-facts" className="break-keep text-[24px] font-black tracking-[-.035em] sm:text-[30px]">교육 수료증 발급 기준과 시점</h2>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            {certificateFacts.map(([label, value]) => (
              <div key={label} className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3">
                <dt className="text-[13px] font-black text-[#176B68]">{label}</dt>
                <dd className="mt-1 break-keep text-[14px] leading-6 text-[#334155]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="completion-proof" className="scroll-mt-20 bg-[#F5F8FC] px-5 py-10 sm:px-6 sm:py-14" aria-labelledby="completion-proof-title">
        <div className="mx-auto max-w-[1120px]">
          <h2 id="completion-proof-title" className="break-keep text-[24px] font-black tracking-[-.035em] sm:text-[30px]">이수증과 교육이수 상세내역서</h2>
          <p className="mt-3 max-w-4xl break-keep text-[15px] leading-7 text-[#334155]">
            ‘이수증’은 기관마다 부르는 이름이 다릅니다. 리셋에서는 기본 수료과정의 교육 수료증이 교육 이수 사실을 증명하고, 별도의 이수증은 심화이수과정에서 발급하는 인지행동기반 재발방지교육 이수증입니다. 교육 내용을 구체적으로 보여 줄 서류가 필요하면 교육이수 상세내역서를 함께 받습니다.
          </p>
          <div className="mt-6 rounded-2xl border border-[#D9E1EB] bg-white">
            <table className="block w-full border-collapse text-left text-[14px] leading-6 text-[#334155] sm:table">
              <caption className="sr-only">검색할 때 쓰는 서류 이름과 리셋에서 실제로 발급하는 서류</caption>
              <thead className="hidden bg-[#EEF4FB] text-[13px] font-black text-[#102A43] sm:table-header-group">
                <tr>
                  <th scope="col" className="px-4 py-3">이렇게 찾으셨다면</th>
                  <th scope="col" className="px-4 py-3">실제 발급서류</th>
                  <th scope="col" className="px-4 py-3">제공 과정</th>
                </tr>
              </thead>
              <tbody className="block sm:table-row-group">
                {searchNames.map(([searched, issued, plans]) => (
                  <tr key={searched} className="block border-t border-[#E2E8F0] px-4 py-3 align-top first:border-t-0 sm:table-row sm:p-0 sm:first:border-t">
                    <td className="block break-keep text-[13px] text-[#52657A] sm:table-cell sm:px-4 sm:py-3 sm:text-[14px] sm:text-[#334155]"><span className="font-bold sm:hidden">검색어: </span>{searched}</td>
                    <th scope="row" className="block break-keep font-black text-[#102A43] sm:table-cell sm:px-4 sm:py-3">{issued}</th>
                    <td className="block break-keep sm:table-cell sm:px-4 sm:py-3"><span className="font-bold text-[#176B68] sm:hidden">제공: </span>{plans}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <figure className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <img
                src="/images/%EC%9D%B8%EC%A7%80%ED%96%89%EB%8F%99%EC%9D%B4%EC%88%98%EC%A6%9D%20%EC%83%98%ED%94%8C.png"
                alt="인지행동기반 재발방지교육 이수증 견본"
                loading="lazy"
                decoding="async"
                className="mx-auto h-auto w-full max-w-[240px]"
              />
              <figcaption className="mt-3 break-keep text-[14px] leading-6 text-[#334155]">
                <strong className="font-black text-[#102A43]">인지행동기반 재발방지교육 이수증</strong>: 생각·감정·행동의 연결(ABC 모형)과 STOP 행동중단 등 인지행동기반 재발방지교육을 이수한 사실을 확인합니다.
              </figcaption>
            </figure>
            <figure className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <img
                src="/images/%EA%B5%90%EC%9C%A1%EC%9D%B4%EC%88%98%EC%83%81%EC%84%B8%EB%82%B4%EC%97%AD%EC%84%9C.jpg"
                alt="교육이수 상세내역서 견본"
                loading="lazy"
                decoding="async"
                className="mx-auto h-auto w-full max-w-[240px]"
              />
              <figcaption className="mt-3 break-keep text-[14px] leading-6 text-[#334155]">
                <strong className="font-black text-[#102A43]">교육이수 상세내역서</strong>: 교육과정명, 수료조건(수강한 강의 수), 수료일자와 장별 학습내용이 기재됩니다. 각 과정 페이지에서 그 과정의 상세내역서 학습내용을 확인할 수 있습니다.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="px-5 py-10 sm:px-6 sm:py-14" aria-labelledby="plan-documents">
        <div className="mx-auto max-w-[1120px]">
          <h2 id="plan-documents" className="break-keep text-[24px] font-black tracking-[-.035em] sm:text-[30px]">교육과정별 발급서류</h2>
          <p className="mt-3 max-w-4xl break-keep text-[15px] leading-7 text-[#334155]">
            모든 과정에서 같은 서류를 주지 않습니다. 신청한 과정에 따라 발급서류가 달라집니다.
          </p>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {planDocuments.map((plan) => (
              <article key={plan.plan} className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <h3 className="text-[18px] font-black">{plan.plan}</h3>
                <ul className="mt-3 grid gap-1.5 text-[14px] leading-6 text-[#334155]">
                  {plan.documents.map((document) => (
                    <li key={document} className="flex gap-2"><span aria-hidden="true" className="font-black text-[#176B68]">✓</span><span className="break-keep">{document}</span></li>
                  ))}
                </ul>
                <p className="mt-3 break-keep text-[13px] leading-6 text-[#52657A]">{plan.note}</p>
              </article>
            ))}
          </div>
          <p className="mt-5 break-keep text-[14px] leading-7 text-[#334155]">
            수용자 서면교육의 기관종합의견서와 가족참여 교육의 서류는 각 안내 페이지에서 확인하세요:{" "}
            <Link href="/prison-education/" className="font-bold !text-[#2457C5] !underline underline-offset-2">수용자 재범방지교육</Link>,{" "}
            <Link href="/family-education/" className="font-bold !text-[#2457C5] !underline underline-offset-2">가족참여형 재범방지교육</Link>.
          </p>
        </div>
      </section>

      <section id="course-certificates" className="scroll-mt-20 bg-[#F5F8FC] px-5 py-10 sm:px-6 sm:py-14" aria-labelledby="course-certificates-title">
        <div className="mx-auto max-w-[1120px]">
          <h2 id="course-certificates-title" className="break-keep text-[24px] font-black tracking-[-.035em] sm:text-[30px]">사건유형별 교육 수료증 안내</h2>
          <p className="mt-3 max-w-4xl break-keep text-[15px] leading-7 text-[#334155]">
            각 과정 페이지에서 그 과정의 수료증 견본, 수료요건, 이수 증빙서류와 재발방지 교육내용을 확인할 수 있습니다.
          </p>
          <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <li key={course.slug}>
                <Link
                  href={`/courses/${course.slug}/#course-certificate`}
                  className="flex min-h-12 items-center rounded-xl border border-[#D9E1EB] bg-white px-4 py-2 text-[14px] font-bold text-[#16243A] transition hover:border-[#164E7A]"
                >
                  {course.certificateTitle} 발급 안내
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-5 py-10 sm:px-6 sm:py-14" aria-labelledby="certificate-submission">
        <div className="mx-auto max-w-[1120px]">
          <h2 id="certificate-submission" className="break-keep text-[24px] font-black tracking-[-.035em] sm:text-[30px]">제출할 때 참고하세요</h2>
          <ul className="mt-4 grid gap-2 text-[15px] leading-7 text-[#334155]">
            <li className="flex gap-2"><span aria-hidden="true" className="font-black text-[#176B68]">·</span><span className="break-keep">수료증과 이수증은 교육에 실제로 참여한 사실을, 재발방지계획서와 실천계획서는 앞으로의 구체적인 재범방지 계획을 보여 주는 자료입니다.</span></li>
            <li className="flex gap-2"><span aria-hidden="true" className="font-black text-[#176B68]">·</span><span className="break-keep">민간 교육기관의 서류이며 법원의 수강명령·이수명령, 조건부 기소유예로 지정된 교육, 도로교통공단의 법정 교통안전교육을 대신하지 않습니다.</span></li>
            <li className="flex gap-2"><span aria-hidden="true" className="font-black text-[#176B68]">·</span><span className="break-keep">제출한 자료를 어떻게 반영할지는 수사기관과 법원이 판단합니다. 특정한 처분이나 판결 결과를 보장하지 않습니다.</span></li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-bold">
            <Link href="/verify-document/" className="!text-[#2457C5] !underline underline-offset-2">발급문서 진위확인</Link>
            <Link href="/guides/prevention-plan/" className="!text-[#2457C5] !underline underline-offset-2">재발방지계획서 작성 방법</Link>
            <Link href="/columns/sentencing-materials-guide/" className="!text-[#2457C5] !underline underline-offset-2">양형자료 종류와 준비 순서</Link>
            <Link href="/courses/" className="!text-[#2457C5] !underline underline-offset-2">사건유형별 재범방지교육 과정과 가격 비교</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
