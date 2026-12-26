import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import Link from "next/link";
import { buttonClass } from "@/app/components/ui/button-styles";
import { siteInfo } from "@/lib/site-info";

export const metadata: Metadata = pageMetadata({
  title: "센터소개 | 리셋 재범방지교육센터",
  description: "리셋 재범방지교육센터 소개. 사건유형별 재범방지교육, 심리상담, 가족참여 과정과 양형자료 준비 서비스를 안내합니다.",
  path: "/about/",
});

/* 이전 기능 나열형 About 화면은 새 정보구조로 교체되어 빌드에서 제외합니다.
const values = [
  [
    "사건 유형 선택",
    "음주운전, 폭력범죄, 성범죄, 마약, 도박, 사기, 무면허운전 등 사건 유형별 교육을 선택할 수 있습니다.",
  ],
  [
    "기본 수료·심화이수·상담 과정",
    "기본 수료과정은 수료증·재발방지계획서·실천계획서 등 기본 양형자료를, 심화이수과정은 인지행동기반 재범방지교육 및 이수증·준법의식교육 및 수료증·반성문 자기점검 및 작성 참고자료·교육소감문·교육이수 상세내역서를 추가로 제공합니다. 심리상담 종합과정은 심화이수과정 구성에 서면 또는 유선 심리상담과 실제 상담내용 및 확인 가능한 사실을 바탕으로 작성·발급하는 상담의견서와 기관 탄원서를 더해 제공합니다.",
  ],
  [
    "온라인 수강",
    "PC와 모바일에서 온라인 교육을 결제 후 바로 들을 수 있습니다. 계획서와 서약서 등 직접 쓰는 서류는 결제 후 바로 쓰고 뽑을 수 있습니다. 수료증은 강의를 모두 들으면 나옵니다.",
  ],
  [
    "운영 전문성",
    siteInfo.businessName +
      "가 운영하며, 심리상담사 1급 자격을 보유한 운영진이 교육 운영에 참여합니다.",
  ],
  [
    "민간 교육기관",
    "국가기관·법률사무소가 아닌 민간 온라인 교육기관입니다. 제출 및 활용 결과는 제출기관 판단에 따라 달라질 수 있습니다.",
  ],
] as const;

function Icon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className + " fill-none stroke-current"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function SectionTitle({
  eyebrow,
  title,
  body,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
}) {
  return (
    <div className="max-w-3xl">
      {eyebrow ? (
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[#176b68]">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="mt-2 text-2xl font-black leading-tight text-slate-950 sm:text-3xl">
        {title}
      </h2>
      {body ? (
        <p className="mt-3 text-sm leading-7 text-slate-700 sm:text-base">
          {body}
        </p>
      ) : null}
    </div>
  );
}

function LegacyAboutPage() {
  return (
    <main className="keep-korean min-h-screen bg-slate-50 text-slate-950">
      <section className="bg-[linear-gradient(135deg,#07111f_0%,#10213f_58%,#173968_100%)] px-4 py-16 text-white sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <p className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-black text-[#9be0d5]">
            민간 온라인 재범방지교육기관
          </p>
          <h1 className="mt-6 max-w-4xl text-3xl font-black leading-tight text-white sm:text-5xl lg:text-6xl">
            사건 유형에 맞는 재범방지교육을 온라인으로 수강하세요
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-100 sm:text-lg">
            교육 선택, 결제, 온라인 수강, 수료증과 과정별 양형자료 확인까지 한
            흐름으로 이용할 수 있는 민간 온라인 교육기관입니다.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/courses"
              className={buttonClass(
                "darkPrimary",
                "lg",
                "rounded-full px-7 font-black focus:ring-offset-[#10213f]",
              )}
            >
              수강 신청하기
            </Link>
            <Link
              href="/certificate"
              className={buttonClass(
                "darkSecondary",
                "lg",
                "rounded-full px-7 font-black focus:ring-offset-[#10213f]",
              )}
            >
              수료증 안내
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionTitle
              eyebrow="About"
              title="무엇을 받을 수 있나요?"
              body="리셋 재범방지교육센터는 사건 유형별 온라인 교육과 수료자료를 제공합니다. 회원은 필요한 교육을 선택하고, 기본 또는 심화이수과정을 결제한 뒤 강의실에서 수강을 시작할 수 있습니다."
            />
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/courses"
                className={buttonClass(
                  "primary",
                  "lg",
                  "rounded-xl px-6 font-black",
                )}
              >
                교육과정 선택
              </Link>
              <Link
                href="/certificate"
                className={buttonClass(
                  "secondary",
                  "lg",
                  "rounded-xl px-6 font-black",
                )}
              >
                제공자료 보기
              </Link>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {values.map(([title, body]) => (
              <article
                key={title}
                className="rounded-[1rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf3f0] text-[#176b68]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-black text-slate-950 sm:text-lg">
                      {title}
                    </h3>
                    <p className="mt-2 text-sm leading-7 text-slate-700">
                      {body}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionTitle
            eyebrow="Courses"
            title="운영 교육과정"
            body="현재 신청 가능한 사건 유형별 교육입니다. 필요한 과정을 선택하면 교육내용과 기본 수료·심화이수 제공자료를 확인할 수 있습니다."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {platformCourseCategories.map((course) => (
              <Link
                key={course.slug}
                href={"/courses/" + course.slug}
                className="rounded-[1rem] border border-slate-200 bg-slate-50 p-5 transition hover:-translate-y-0.5 hover:border-[#176b68] hover:bg-white hover:shadow-[0_16px_36px_rgba(15,23,42,0.1)]"
              >
                <h3 className="text-lg font-black text-slate-950">
                  {course.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-700">
                  {course.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="support" className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionTitle
            eyebrow="Support"
            title="문의 및 운영 정보"
            body="교육 선택, 결제, 수강, 자료 출력 과정에서 문제가 있으면 고객센터로 문의해 주세요."
          />
          <div className="rounded-[1.25rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="grid gap-2 text-sm leading-7 text-slate-800 sm:grid-cols-2">
              <p>
                <span className="font-black">고객센터</span>{" "}
                {siteInfo.supportPhone}
              </p>
              <p>
                <span className="font-black">상담 가능 시간</span>{" "}
                {siteInfo.supportHours}
              </p>
              <p>
                <span className="font-black">상호</span> {siteInfo.businessName}
              </p>
              <p>
                <span className="font-black">사업자등록번호</span>{" "}
                {siteInfo.businessNumber}
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

*/

function AboutIcon({ className = "h-6 w-6" }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className + " fill-none stroke-current"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>;
}

const aboutCourseLevels = [
  ["기본과정", "기본 재범방지교육과 양형자료"],
  ["심화이수과정", "심화교육과 추가 이수·작성자료"],
  ["심리상담 종합과정", "전문 심리상담과 맞춤형 종합자료"],
  ["가족참여 종합과정", "심리상담 종합과정 전체 + 가족참여형 재범방지교육"],
] as const;

const aboutSentencingMaterials = [
  "수료증",
  "재발방지계획서",
  "실천계획서",
  "교육이수 상세내역서",
  "교육소감문",
  "상담의견서·기관탄원서",
  "가족 명의 수료증과 가족의 재범방지 노력을 담은 자료",
] as const;

function AboutSectionHeading({
  number,
  title,
  body,
}: {
  number: string;
  title: string;
  body: string;
}) {
  return (
    <div className="max-w-4xl">
      <p className="text-sm font-black tracking-[0.18em] text-[#176b68]">
        {number}
      </p>
      <h2 className="mt-3 break-keep text-2xl font-black leading-tight text-slate-950 sm:text-3xl">
        {title}
      </h2>
      <p className="mt-4 break-keep text-base font-medium leading-8 text-slate-700">
        {body}
      </p>
    </div>
  );
}

export default function AboutPage() {
  return (
    <main className="keep-korean min-h-screen bg-slate-50 text-slate-950">
      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#07111f_0%,#10213f_58%,#173968_100%)] px-4 py-16 text-white sm:px-6 lg:px-8 lg:py-24">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_24%,rgba(23,107,104,0.3),transparent_34%)]" />
        <div className="relative mx-auto max-w-7xl">
          <p className="text-sm font-black uppercase tracking-[0.22em] text-[#9be0d5]">
            ABOUT
          </p>
          <h1 className="mt-5 max-w-4xl break-keep text-4xl font-black leading-[1.15] text-white sm:text-5xl lg:text-6xl">
            재범방지를 위한 교육부터 양형자료까지
          </h1>
          <p className="mt-5 max-w-4xl break-keep text-lg font-black leading-8 text-[#9be0d5] sm:text-xl">
            심리상담사 1급이 운영하는 재범방지교육 전문기관
          </p>
          <div className="mt-6 max-w-4xl space-y-4 text-base font-medium leading-8 text-slate-100 sm:text-lg">
            <p className="break-keep">
              리셋 재범방지교육센터는 사건 유형과 개인의 상황에 맞는
              재범방지교육을 제공하고, 교육 이수와 구체적인 재범방지 노력을
              체계적으로 정리한 양형자료를 함께 준비할 수 있도록 지원하는 온라인
              교육기관입니다.
            </p>
            <p className="break-keep">
              음주운전·성범죄·디지털성범죄·폭력범죄·마약·도박·사기·난폭·보복운전 등
              다양한 사건 유형에 맞춰 교육과정을 운영하며, 단순한 교육 이수에
              그치지 않고 자신의 행동을 돌아보고 재범방지를 위한 구체적인 계획을
              세울 수 있도록 구성하고 있습니다.
            </p>
          </div>
          <div className="mt-8 grid max-w-xl grid-cols-2 gap-3">
            <Link
              href="/courses"
              className={buttonClass(
                "darkPrimary",
                "lg",
                "min-w-0 rounded-xl px-3 text-center text-sm font-black focus:ring-offset-[#10213f] sm:px-7 sm:text-base",
              )}
            >
              교육과정 선택
            </Link>
            <Link
              href="/certificate"
              className={buttonClass(
                "darkSecondary",
                "lg",
                "min-w-0 rounded-xl px-3 text-center text-sm font-black focus:ring-offset-[#10213f] sm:px-7 sm:text-base",
              )}
            >
              제공자료 보기
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-[1fr_0.8fr]">
          <AboutSectionHeading
            number="01"
            title="사건 유형에 맞춘 재범방지교육"
            body="모든 사건에 동일한 교육을 제공하지 않습니다. 각 사건 유형에서 나타날 수 있는 재범 위험요인과 문제행동을 이해하고, 자신의 행동을 돌아보며 구체적인 재발방지 방법을 세울 수 있도록 교육과정을 구성합니다."
          />
          <div className="grid grid-cols-2 gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-4 lg:grid-cols-2">
            {[
              "음주운전",
              "성범죄",
              "디지털성범죄",
              "폭력범죄",
              "마약",
              "도박",
              "사기",
              "난폭·보복운전",
            ].map((item) => (
              <div
                key={item}
                className="flex min-h-12 items-center gap-2 rounded-xl bg-slate-50 px-3 text-sm font-black text-[#173968]"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#eaf3f0] text-[#176b68]">
                    <AboutIcon className="h-4 w-4" />
                </span>
                <span className="break-keep">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <AboutSectionHeading
            number="02"
            title="필요한 수준에 따라 선택하는 교육과정"
            body="기본과정 · 심화이수과정 · 심리상담 종합과정 · 가족참여 종합과정으로 구성되어 있습니다. 기본적인 재범방지교육부터 인지행동기반 심화교육, 전문 심리상담, 가족이 함께 참여하는 재범방지교육까지 필요한 수준에 따라 선택할 수 있습니다."
          />
          <div className="mt-9 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {aboutCourseLevels.map(([title, body], index) => (
              <article
                key={title}
                className="relative rounded-2xl border border-slate-200 bg-slate-50 p-5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#173968] text-sm font-black text-white">
                  {index + 1}
                </span>
                <h3 className="mt-5 text-lg font-black text-slate-950">
                  {title}
                </h3>
                <p className="mt-3 break-keep text-sm font-semibold leading-7 text-slate-700">
                  {body}
                </p>
                {index < aboutCourseLevels.length - 1 ? (
                  <span className="absolute -bottom-4 left-1/2 z-10 -translate-x-1/2 text-xl font-black text-[#176b68] md:hidden">
                    ↓
                  </span>
                ) : null}
              </article>
            ))}
          </div>
          <p className="mt-6 text-sm font-semibold leading-7 text-slate-600">
            상세한 가격과 과정별 구성은 교육과정 페이지에서 확인할 수 있습니다.
          </p>
        </div>
      </section>

      <section className="px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 overflow-hidden rounded-3xl bg-[#07111f] p-6 text-white shadow-[0_24px_70px_rgba(7,17,31,0.2)] sm:p-9 lg:grid-cols-[1.05fr_0.95fr] lg:p-12">
          <div>
            <p className="text-sm font-black tracking-[0.18em] text-[#9be0d5]">
              03
            </p>
            <h2 className="mt-3 break-keep text-2xl font-black leading-tight sm:text-3xl">
              교육을 구체적인 양형자료로
            </h2>
            <div className="mt-5 space-y-4 text-base font-medium leading-8 text-slate-200">
              <p className="break-keep">
                단순히 강의를 듣고 수료증만 발급하는 데 그치지 않습니다. 교육
                이수와 재범방지 노력, 구체적인 실천계획을 체계적으로 정리하여
                다양한 양형자료를 준비할 수 있도록 지원합니다.
              </p>
              <p className="break-keep">
                과정에 따라 수료증, 재발방지계획서, 실천계획서, 교육이수
                상세내역서, 교육소감문 등 다양한 양형자료를 제공하며, 심리상담
                종합과정에서는 전문 심리상담을 바탕으로 한 상담의견서와
                기관탄원서, 가족참여 종합과정에서는 가족 명의 수료증과 가족의
                재범방지 노력을 담은 자료까지 제공합니다.
              </p>
            </div>
          </div>
          <div className="grid content-start gap-2 rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {aboutSentencingMaterials.map((item) => (
              <div
                key={item}
                className="flex items-start gap-3 rounded-xl bg-white/10 p-3 text-sm font-bold leading-6 text-white"
              >
                <span className="mt-0.5 shrink-0 text-[#9be0d5]">
                    <AboutIcon className="h-5 w-5" />
                </span>
                <span className="break-keep">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-2">
          <article className="rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
            <AboutSectionHeading
              number="04"
              title="전문 심리상담과 함께하는 종합과정"
              body="보다 심층적인 과정이 필요한 경우 전문 심리상담을 통해 사건 경위와 현재 상태, 생활환경 및 재범방지 노력을 살펴보고, 실제 상담내용과 확인 가능한 사실을 바탕으로 상담자료를 작성·발급합니다."
            />
          </article>
          <article className="rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
            <AboutSectionHeading
              number="05"
              title="가족과 함께 준비하는 재범방지"
              body="재범방지는 당사자의 노력뿐 아니라 가까운 가족의 이해와 지원도 중요합니다. 가족참여형 재범방지교육을 통해 가족이 재범 위험요인을 이해하고, 일상에서 실천할 수 있는 구체적인 대응·지원방법을 학습할 수 있도록 합니다."
            />
          </article>
        </div>
      </section>

      <section id="support" className="px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto grid max-w-7xl items-start gap-8 lg:grid-cols-[1fr_0.8fr]">
          <AboutSectionHeading
            number="06"
            title="교육과 상담의 전문성을 바탕으로"
            body={`리셋 재범방지교육센터는 ${siteInfo.businessName}가 운영하며, 심리상담사 1급 자격을 보유한 운영진이 교육 운영과 상담에 참여합니다. 사건유형별 교육에 인지행동기반(CBT) 재범방지교육과 준법의식 교육을 연계하고, 수용자 서면교육은 센터가 자체 개발한 전문교재로 진행합니다. 발급하는 수료증과 교육이수 상세내역서는 발급번호로 진위를 확인할 수 있으며, 수용자 심화솔루션과정에는 개인별 기관종합의견서를 제공합니다. 교육내용과 제공자료가 단순한 형식적 수료에 머무르지 않고 실제 자기점검과 재범방지 실천으로 이어질 수 있도록 운영하고 있습니다.`}
          />
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-black text-[#173968]">
              문의 및 운영 정보
            </h3>
            <div className="mt-4 grid gap-3 text-sm font-semibold leading-7 text-slate-700">
              <p>
                <span className="mr-2 font-black text-slate-950">운영기관</span>
                {siteInfo.businessName}
              </p>
              <p>
                <span className="mr-2 font-black text-slate-950">고객센터</span>
                {siteInfo.supportPhone}
              </p>
              <p>
                <span className="mr-2 font-black text-slate-950">
                  상담 가능 시간
                </span>
                {siteInfo.supportHours}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <div className="mx-auto max-w-7xl rounded-2xl border border-slate-200 bg-white p-5 text-sm font-medium leading-7 text-slate-600">
          <p className="font-black text-slate-800">안내</p>
          <p className="mt-2 break-keep">
            본 센터는 재범방지를 위한 교육·상담 서비스를 제공하며 법률상담이나
            법률대리를 제공하지 않습니다. 제공자료의 제출 여부 및 활용 결과는
            제출기관의 판단에 따라 달라질 수 있습니다.
          </p>
        </div>
      </section>
    </main>
  );
}
