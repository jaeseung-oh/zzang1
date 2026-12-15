import Link from "next/link";

// One home section, rendered once for PC and mobile, that answers the four things people search for
// before choosing a course: 재범방지교육, 재발방지교육, 수료증 and 이수증. Every line restates what the
// site actually provides (docs/seo/SEO_GUIDE.md section 2): no exam, no 시험평가결과서, no scan code on the
// certificate, and "이수증" is the 심화이수과정's 인지행동기반 재발방지교육 이수증 plus the 교육이수 상세내역서.
const intents = [
  {
    id: "home-intent-recidivism",
    label: "재범방지교육",
    title: "사건유형별 재범방지교육",
    points: [
      "사건이 일어난 원인과 사건유형별 재범 위험요인을 점검합니다.",
      "법적 책임과 피해자에게 미친 영향을 이해합니다.",
      "STOP 행동중단 등 대처방법을 배우고, 심화이수과정에서는 인지행동기반 재발방지교육(ABC 모형)을 더합니다.",
    ],
    link: { href: "/courses/", text: "사건유형별 재범방지교육 전체 보기" },
  },
  {
    id: "home-intent-relapse",
    label: "재발방지교육",
    title: "재발방지교육과 실천계획",
    points: [
      "문제행동이 반복되는 상황과 자기합리화하는 생각을 찾아냅니다.",
      "위험상황에서 멈추고 피하는 대처방법을 연습합니다.",
      "재발방지계획서·실천계획서·서약서로 구체적인 계획을 정리합니다.",
    ],
    link: { href: "/guides/prevention-plan/", text: "재발방지계획서 작성 방법" },
  },
  {
    id: "home-intent-certificate",
    label: "수료증",
    title: "교육 수료증 발급",
    points: [
      "신청한 과정의 모든 강의를 수강하면(각 강의 영상 80% 이상 시청) 즉시 발급됩니다.",
      "수료증마다 고유 발급번호가 있어 발급문서 진위확인 페이지에서 확인할 수 있습니다.",
      "내 강의실에서 바로 인쇄하거나 PDF로 저장합니다.",
    ],
    link: { href: "/education-certificates/", text: "재범방지교육 수료증 발급 안내" },
  },
  {
    id: "home-intent-completion",
    label: "이수증",
    title: "교육 이수증·이수 증빙서류",
    points: [
      "기본 수료과정은 수료증이 교육 이수 사실을 증명합니다.",
      "심화이수과정은 인지행동기반 재발방지교육 이수증과 교육이수 상세내역서(수강 강의 수와 학습내용 기재)를 더합니다.",
      "별도 시험은 없으며 시험평가결과서는 발급하지 않습니다.",
    ],
    link: { href: "/education-certificates/#completion-proof", text: "교육 이수증·교육이수 상세내역서 안내" },
  },
] as const;

export default function HomeSearchIntentGuide() {
  return (
    <section className="bg-white px-5 py-12 md:px-6 md:py-16 lg:px-8" aria-labelledby="home-search-intent-title">
      <div className="mx-auto max-w-[430px] md:max-w-7xl">
        <p className="text-xs font-black tracking-[.14em] text-[#176B68]">EDUCATION &amp; DOCUMENTS</p>
        <h2 id="home-search-intent-title" className="mt-2 break-keep text-[24px] font-black leading-tight tracking-[-.03em] text-[#16243A] md:text-[32px]">
          재범방지교육·재발방지교육과 수료증·이수증 안내
        </h2>
        <p className="mt-3 max-w-4xl break-keep text-[15px] leading-7 text-[#475569]">
          리셋재범방지교육센터는 사건유형별 재범방지교육과 재발방지 실천계획을 함께 진행하고, 교육을 마치면 실제 수강 기록을 바탕으로 수료증과 이수 증빙서류를 발급합니다. 교육 수료증과 이수증은 민간 교육기관의 교육 이수 확인서류이며, 법원의 수강명령·이수명령을 대신하지 않습니다.
        </p>
        <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {intents.map((intent) => (
            <article key={intent.id} id={intent.id} className="flex flex-col rounded-2xl border border-[#DFE5EC] bg-[#F8FAFC] p-5">
              <p className="text-[12px] font-black tracking-[.08em] text-[#176B68]">{intent.label}</p>
              <h3 className="mt-1 break-keep text-[18px] font-black leading-snug text-[#16243A]">{intent.title}</h3>
              <ul className="mt-3 grid gap-2 text-[14px] leading-6 text-[#334155]">
                {intent.points.map((point) => (
                  <li key={point} className="flex gap-2">
                    <span aria-hidden="true" className="font-black text-[#176B68]">·</span>
                    <span className="break-keep">{point}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={intent.link.href}
                className="mt-auto inline-flex min-h-11 items-center pt-4 text-[14px] font-black !text-[#1D4E89] !underline underline-offset-4"
              >
                {intent.link.text} →
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
