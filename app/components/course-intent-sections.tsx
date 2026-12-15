import Link from "next/link";
import type { CourseCategory } from "@/lib/course/platform-courses";
import { getCompletionDetailHeadings, getRelapsePreventionChapters } from "@/lib/course/relapse-prevention-content";

// Two course-page sections for the 재발방지교육 and 이수증 search intents. Both are built from the
// course's own 재범방지 교육 이수 상세 내역서 (lib/course/completion-detail-content.ts) and the documents
// the site actually issues (documents() in course-detail-redesign.tsx, SEO_GUIDE.md section 2):
// no exam, no 시험평가결과서, and 이수증 means the 심화이수과정's 인지행동기반 재발방지교육 이수증.

export function CourseRelapsePreventionSection({ course }: { course: CourseCategory }) {
  const chapters = getRelapsePreventionChapters(course.slug);
  if (!chapters.length) return null;
  const isCompliance = course.id === "legal-compliance-awareness";
  const heading = isCompliance ? `${course.title} 인지왜곡 점검과 준법생활 실천계획` : `${course.shortTitle} 재발방지교육 내용과 실천방법`;
  return (
    <section id="course-relapse-prevention" className="scroll-mt-20 px-5 pb-10 sm:px-6 sm:pb-16" aria-labelledby="course-relapse-prevention-title">
      <div className="mx-auto max-w-[1120px]">
        <p className="text-xs font-black tracking-[.14em] text-[#176B68]">RELAPSE PREVENTION</p>
        <h2 id="course-relapse-prevention-title" className="mt-3 break-keep text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
          {heading}
        </h2>
        <p className="mt-3 max-w-4xl break-keep text-[15px] leading-7 text-[#334155]">
          {course.title}은 같은 행동이 반복되지 않도록 재발 위험상황과 스스로를 합리화하는 생각을 점검하고, 실제로 지킬 수 있는 실천계획을 세우는 과정을 포함합니다. 아래는 이 과정의 교육이수 상세내역서에 기재되는 학습내용 가운데 재발방지에 해당하는 부분입니다.
        </p>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {chapters.map((chapter) => (
            <article key={chapter.heading} className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="break-keep text-[17px] font-black text-[#102A43]">{chapter.heading}</h3>
              {chapter.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="mt-2 break-keep text-[14px] leading-7 text-[#334155]">{paragraph}</p>
              ))}
            </article>
          ))}
        </div>
        <p className="mt-5 max-w-4xl break-keep rounded-xl bg-[#F5F8FC] px-4 py-3 text-[14px] leading-7 text-[#334155]">
          교육을 마친 뒤에는 제공되는 예시문을 참고해 {course.shortTitle === "준법의식" ? "" : `${course.shortTitle} `}재발방지계획서·실천계획서·서약서를 본인 상황에 맞게 작성합니다. 계획서에는 다짐보다 위험신호, 중단 행동, 대안 행동처럼 확인할 수 있는 내용을 적습니다.{" "}
          <Link href="/guides/prevention-plan/" className="font-bold !text-[#2457C5] !underline underline-offset-2">재발방지계획서 작성 방법</Link>
        </p>
      </div>
    </section>
  );
}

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
    <section id="course-completion-proof" className="scroll-mt-20 bg-[#F5F8FC] px-5 py-10 sm:px-6 sm:py-16" aria-labelledby="course-completion-proof-title">
      <div className="mx-auto max-w-[1120px]">
        <p className="text-xs font-black tracking-[.14em] text-[#176B68]">PROOF OF COMPLETION</p>
        <h2 id="course-completion-proof-title" className="mt-3 break-keep text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
          {course.shortTitle} 교육 이수증·이수 증빙서류 안내
        </h2>
        <p className="mt-3 max-w-4xl break-keep text-[15px] leading-7 text-[#334155]">
          ‘이수증’이라는 이름으로 찾으셨다면 실제 발급되는 서류 이름을 먼저 확인하세요. {course.title}의 교육 이수 사실은 신청한 과정에 따라 아래 서류로 증명합니다. 기본 수료과정에서는 {course.certificateTitle}이 이수 사실을 증명하고, 별도의 이수증이 필요하면 심화이수과정을 선택합니다.
        </p>
        <div className="mt-6 rounded-2xl border border-[#D9E1EB] bg-white">
          <table className="block w-full border-collapse text-left text-[14px] leading-6 text-[#334155] sm:table">
            <caption className="sr-only">{course.title} 교육 이수 증빙서류와 제공 과정</caption>
            <thead className="hidden bg-[#EEF4FB] text-[13px] font-black text-[#102A43] sm:table-header-group">
              <tr>
                <th scope="col" className="px-4 py-3">발급서류</th>
                <th scope="col" className="px-4 py-3">증명하는 내용</th>
                <th scope="col" className="px-4 py-3">제공 과정</th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {rows.map(([title, proves, plans]) => (
                <tr key={title} className="block border-t border-[#E2E8F0] px-4 py-3 align-top first:border-t-0 sm:table-row sm:p-0 sm:first:border-t">
                  <th scope="row" className="block break-keep font-black text-[#102A43] sm:table-cell sm:px-4 sm:py-3">{title}</th>
                  <td className="block break-keep sm:table-cell sm:px-4 sm:py-3"><span className="font-bold text-[#176B68] sm:hidden">증명: </span>{proves}</td>
                  <td className="block break-keep sm:table-cell sm:px-4 sm:py-3"><span className="font-bold text-[#176B68] sm:hidden">제공: </span>{plans}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {basic.length ? (
          <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <h3 className="break-keep text-[17px] font-black text-[#102A43]">교육이수 상세내역서에 기재되는 {course.shortTitle} 학습내용</h3>
            <ol className="mt-3 grid gap-2 text-[14px] leading-6 text-[#334155] sm:grid-cols-2">
              {basic.map((item, index) => (
                <li key={item} className="flex gap-2"><span className="font-black text-[#176B68]">{index + 1}.</span><span className="break-keep">{item}</span></li>
              ))}
            </ol>
            {advanced.length ? (
              <p className="mt-3 break-keep text-[13px] leading-6 text-[#52657A]">
                심화이수과정 추가 학습: {advanced.join(" · ")}
              </p>
            ) : null}
          </div>
        ) : null}
        <ul className="mt-5 grid gap-2 text-[14px] leading-6 text-[#334155]">
          <li className="flex gap-2"><span aria-hidden="true" className="font-black text-[#176B68]">·</span><span className="break-keep">별도 시험은 없습니다. 수료 기준은 강의 수강 완료이며 시험평가결과서는 발급하지 않습니다.</span></li>
          <li className="flex gap-2"><span aria-hidden="true" className="font-black text-[#176B68]">·</span><span className="break-keep">이수증과 상세내역서도 수료요건을 충족하면 내 강의실에서 바로 인쇄하거나 PDF로 저장할 수 있으며, 발급번호로 진위를 확인할 수 있습니다.</span></li>
          <li className="flex gap-2"><span aria-hidden="true" className="font-black text-[#176B68]">·</span><span className="break-keep">민간 교육기관의 교육 이수 확인서류이며 법원의 수강명령·이수명령을 대신하지 않습니다. 제출한 자료의 반영 여부는 수사기관과 법원이 판단합니다.</span></li>
        </ul>
        <p className="mt-5">
          <Link href="/education-certificates/" className="inline-flex min-h-11 items-center text-[14px] font-black !text-[#1D4E89] !underline underline-offset-4">
            교육과정별 수료증·이수증 발급서류 전체 안내 →
          </Link>
        </p>
      </div>
    </section>
  );
}
