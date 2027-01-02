import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { shareCard } from "@/lib/seo/share-image";
import Link from "next/link";
import FaqAccordion from "@/app/components/faq-accordion";
import { familyFaqs } from "@/lib/faq/faq-content";
import MobileFamilySelector from "@/app/components/mobile-family-selector";
import { FAMILY_EDUCATION_PRICES, familyBasicIncludes, familyComprehensiveProducts, familyCourses, familyPracticeIncludes } from "@/lib/course/family-education";

export const metadata: Metadata = pageMetadata({
  title: "가족참여형 재범방지교육 | 리셋재범방지교육센터",
  description: "가족과 보호자가 위험요인을 이해하고 재범방지 실천을 함께 준비하는 가족교육. 가족 명의 수료증과 실천계획서를 준비합니다.",
  path: "/family-education/",
  image: shareCard("family-education", "가족참여형 재범방지교육"),
});
const won = (value: number) => value.toLocaleString("ko-KR") + "원";
const featuredFamilyCourses = [
  familyCourses.find((course) => course.key === "dui")!,
  familyCourses.find((course) => course.key === "sexual-offense")!,
  { ...familyCourses.find((course) => course.key === "sexual-offense")!, key: "digital-sexual-offense", title: "디지털성범죄 재범방지 가족교육", description: "디지털성범죄의 피해 영향과 온라인 환경의 위험요인을 가족이 함께 이해하고, 타인의 의사와 경계를 존중하는 생활환경과 책임 있는 재범방지 지원방법을 학습합니다.", core: ["디지털 환경의 재범 위험요인 이해", "피해자 관점과 타인의 경계 존중", "온라인 생활환경 점검", "문제행동을 감싸지 않는 가족의 태도", "지속적인 교육과 자기관리 지원"], digitalShared: true },
  familyCourses.find((course) => course.key === "violence")!,
];

const familyMaterials = [
  ["가족 명의 교육 수료증", "가족이 교육을 실제 이수한 사실을 확인하는 자료", "기본형부터 포함"],
  ["가족 재범방지 실천계획서", "가족이 생활 속 지원과 대응 계획을 직접 정리하는 자료", "실천형 이상 포함"],
  ["가족 탄원서 작성 및 예시자료", "가족이 직접 탄원서를 작성할 때 참고하는 방법과 가상 예시", "실천형 이상 포함"],
] as const;

export default function FamilyEducationRedesign() {
  return <main className="min-h-screen bg-[#F4F7FB] text-[#172033]">
    <section className="bg-white px-4 pb-10 pt-9 sm:px-6 sm:pb-14 sm:pt-14"><div className="mx-auto max-w-6xl">
      <p className="text-xs font-black tracking-[.16em] text-[#2457C5]">가족참여형 재범방지교육</p>
      <h1 className="mt-3 max-w-4xl break-keep text-[30px] font-black leading-[1.2] tracking-[-.03em] text-[#16243A] sm:text-5xl">가족의 재범방지 노력도 선처 자료로 준비하세요.</h1>
      <p className="mt-5 max-w-4xl break-keep text-[15px] font-medium leading-7 text-[#526176] sm:text-lg sm:leading-8">형사사건 당사자뿐 아니라 가족도 재범방지를 위해 함께 노력하고 있다는 사실을 보여주는 것이 중요합니다. 가족이 직접 재범방지교육을 이수하고, 가족 명의 수료증과 가족이 작성한 실천계획 등을 수사기관·법원 등에 제출할 양형자료로 준비할 수 있습니다.</p>
      <div className="mt-8 grid gap-3 md:grid-cols-3">{familyMaterials.map(([title, body, availability], index) => <article key={title} className="rounded-2xl border border-[#D9E2EC] bg-[#F8FAFC] p-5"><div className="flex items-center justify-between gap-3"><span className="text-xs font-black text-[#2457C5]">DOCUMENT {String(index + 1).padStart(2, "0")}</span><span className="rounded-full bg-[#E8EEF5] px-2.5 py-1 text-[11px] font-black text-[#23476C]">{availability}</span></div><h2 className="mt-4 text-[17px] font-black">{title}</h2><p className="mt-2 break-keep text-sm font-medium leading-6 text-[#627188]">{body}</p></article>)}</div>
      <p className="mt-4 break-keep rounded-xl bg-[#FFF8E8] px-4 py-3 text-xs font-semibold leading-5 text-[#6F5528] sm:text-sm">기본형은 교육영상과 가족 명의 수료증만 포함합니다. 실천계획서와 가족 탄원서 작성 참고자료는 실천형 및 가족참여 심리상담 종합과정에 포함됩니다.</p>
    </div></section>

    <section id="family-products" className="scroll-mt-20 px-4 py-10 sm:px-6 sm:py-14"><div className="mx-auto max-w-6xl">
      <p className="text-xs font-black tracking-[.14em] text-[#2457C5]">교육상품 비교</p><h2 className="mt-2 break-keep text-[25px] font-black sm:text-3xl">기본형과 실천형을 비교하세요</h2>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">{[{name:"가족교육 기본형",price:FAMILY_EDUCATION_PRICES.BASIC,items:familyBasicIncludes,suffix:"basic"},{name:"가족교육 실천형",price:FAMILY_EDUCATION_PRICES.PRACTICE,items:familyPracticeIncludes,suffix:"practice",featured:true}].map(plan => <article key={plan.name} className={`flex flex-col rounded-2xl border-2 bg-white p-5 sm:p-7 ${plan.featured ? "border-[#2457C5]" : "border-[#D9E2EC]"}`}><div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-black">{plan.name}</h3><p className="mt-2 text-3xl font-black text-[#173968]">{won(plan.price)}</p></div>{plan.featured ? <span className="rounded-full bg-[#2457C5] px-2.5 py-1 text-[11px] font-black text-white">실천자료 포함</span> : null}</div><ul className="mt-5 grid gap-2 text-sm font-bold text-slate-700">{plan.items.map(item => <li key={item} className="flex gap-2"><span className="text-[#2457C5]">✓</span>{item}</li>)}</ul><div className="mt-6 grid grid-cols-2 gap-2 border-t border-slate-200 pt-5">{featuredFamilyCourses.map(course => <Link key={`${course.key}-${plan.suffix}`} href={`/checkout/order?category=${course.categoryId}&productId=${course.courseId}-${plan.suffix}`} className={`flex min-h-12 items-center justify-center rounded-xl px-2 text-center text-xs font-black sm:text-sm ${plan.featured ? "bg-[#173968] !text-white" : "border border-[#173968] !text-[#173968]"}`}>{course.title.replace(" 재범방지 가족교육", "").replace(" 가족교육", "")} 선택</Link>)}</div></article>)}</div>
    </div></section>

    <section id="family-comprehensive" className="scroll-mt-20 bg-[#172B45] px-4 py-12 text-white sm:px-6 sm:py-16"><div className="mx-auto max-w-6xl">
      <p className="text-xs font-black tracking-[.14em] text-[#E2C48B]">별도 통합상품</p><h2 className="mt-3 break-keep text-[26px] font-black sm:text-4xl">가족참여 심리상담 종합과정</h2><p className="mt-4 max-w-4xl break-keep text-sm leading-7 text-slate-200 sm:text-base">가족교육 실천형 구성에 당사자의 심화 재범방지교육, 서면 또는 유선 심리상담, 상담내용을 반영한 관련 제공자료를 함께 구성한 과정입니다.</p>
      <div className="mt-6 grid gap-3 rounded-2xl border border-white/15 bg-white/[.06] p-5 text-sm sm:grid-cols-2"><div><strong className="text-[#E2C48B]">가족교육 실천형</strong><p className="mt-2 leading-6 text-slate-200">가족 교육·수료증·실천계획서·가족이 직접 작성하는 탄원서 참고자료</p></div><div><strong className="text-[#E2C48B]">종합과정 추가 구성</strong><p className="mt-2 leading-6 text-slate-200">당사자 심화교육·심리상담·상담 검토 후 작성되는 상담 관련 자료</p></div></div>
      <div className="mt-8 grid gap-4 md:grid-cols-2">{familyComprehensiveProducts.map(product => <article key={product.id} className="flex flex-col rounded-2xl bg-white p-5 text-[#172033] sm:p-6"><h3 className="break-keep text-lg font-black">{product.title}</h3><p className="mt-3 text-3xl font-black text-[#2457C5]">{won(FAMILY_EDUCATION_PRICES.COMPREHENSIVE)}</p><ul className="mt-5 grid gap-2 text-sm font-bold leading-6 text-slate-700">{product.cardIncludes.map(item => <li key={item} className="flex gap-2"><span className="text-[#2457C5]">✓</span><span className="break-keep">{item}</span></li>)}</ul><Link href={`/checkout/order?category=${product.categoryId}&productId=${product.id}`} className="mt-6 flex min-h-12 items-center justify-center rounded-xl bg-[#173968] px-4 text-center font-black !text-white">이 과정 선택하기</Link></article>)}</div>
      <p className="mt-7 rounded-xl border border-white/15 bg-white/[.06] px-4 py-4 text-xs font-medium leading-6 text-slate-200 sm:text-sm">가족 명의 수료증은 가족이 교육을 실제 이수한 뒤 발급됩니다. 가족 탄원서 자료는 기관이 대신 작성·발급하는 문서가 아니라 가족이 직접 작성하도록 돕는 교육용 참고자료입니다. 법률자문을 제공하거나 특정 법적 결과를 보장하지 않습니다.</p>
    </div></section>
    <section className="bg-[#F5F8FC] px-4 py-10 sm:px-6 sm:py-14" aria-labelledby="family-faq"><div className="mx-auto max-w-6xl">
      <p className="text-xs font-black tracking-[.14em] text-[#2457C5]">FAQ</p>
      <h2 id="family-faq" className="mt-2 break-keep text-[25px] font-black sm:text-3xl">가족교육 자주 묻는 질문</h2>
      <div className="mt-6"><FaqAccordion items={familyFaqs} /></div>
    </div></section>
  </main>;
}

function LegacyFamilyEducationPage() {
  return <main className="mobile-family-page min-h-screen bg-[#F4F7FB] text-[#172033]">
    <MobileFamilySelector courses={featuredFamilyCourses.map((course) => ({ key: course.key, title: course.title, categoryId: course.categoryId, courseId: course.courseId, digitalShared: "digitalShared" in course ? course.digitalShared : false }))} comprehensive={familyComprehensiveProducts.map(({ id, categoryId, title }) => ({ id, categoryId, title }))} prices={{ basic: FAMILY_EDUCATION_PRICES.BASIC, practice: FAMILY_EDUCATION_PRICES.PRACTICE, comprehensive: FAMILY_EDUCATION_PRICES.COMPREHENSIVE }} />
    <section className="bg-gradient-to-br from-[#102D55] via-[#173968] to-[#2457C5] px-5 py-16 text-white sm:py-20">
      <div className="mx-auto grid max-w-6xl gap-9 lg:grid-cols-[.85fr_1.15fr] lg:items-center lg:gap-14">
        <div>
          <p className="text-xs font-extrabold tracking-[.2em] text-blue-200 sm:text-sm">RESET FAMILY EDUCATION</p>
          <h1 className="mt-4 break-keep text-4xl font-black tracking-tight sm:text-5xl">가족참여형 재범방지교육</h1>
          <p className="mt-6 max-w-xl break-keep text-2xl font-extrabold leading-[1.35] sm:text-3xl">가족도 재범방지를 위해<br className="hidden sm:block"/> 무엇을 해야 하는지 배울 수 있습니다.</p>
          <p className="mt-6 max-w-xl break-keep border-l-4 border-blue-300 pl-4 text-[17px] font-bold leading-8 text-white">가족의 걱정을 넘어, 재범방지를 위한 구체적인 실천으로 이어지도록 돕는 교육입니다.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row"><a href="#family-courses" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-6 font-black !text-[#173968]">가족교육 과정 선택하기</a><a href="#family-comprehensive" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-6 font-black !text-white">가족참여 종합과정 보기</a></div>
        </div>
        <div className="overflow-hidden rounded-3xl border border-white/20 bg-white/[.08] shadow-[0_24px_60px_rgba(4,17,38,.22)] backdrop-blur-sm">
          <section className="px-5 py-6 sm:px-7 sm:py-7">
            <p className="text-xs font-black tracking-[.14em] text-blue-200">가족교육이란</p>
            <p className="mt-3 break-keep text-[16px] font-medium leading-7 text-blue-50 sm:text-[17px] sm:leading-8">리셋재범방지교육센터의 가족교육은 교육대상자의 <strong className="font-extrabold text-white">재범 위험요인</strong>과 재범으로 이어질 수 있는 상황을 가족이 이해하고, 실제 생활에서 어떻게 대응하고 <strong className="font-extrabold text-white">관리·지원</strong>해야 하는지를 배우는 가족·보호자 대상 교육과정입니다.</p>
          </section>
          <section className="border-t border-white/15 px-5 py-6 sm:px-7 sm:py-7">
            <p className="text-xs font-black tracking-[.14em] text-blue-200">교육에서 배우는 것</p>
            <p className="mt-3 break-keep text-[16px] font-medium leading-7 text-blue-50 sm:text-[17px] sm:leading-8">음주운전의 음주·차량관리, 성범죄의 위험상황과 경계 설정, 폭력범죄의 분노·갈등상황 대응 등 각 범죄유형에 맞는 재범 위험요인과 <strong className="font-extrabold text-white">가족의 구체적인 대응방법</strong>을 학습하고, 교육 이후에도 실천할 수 있는 <strong className="font-extrabold text-white">재범방지 계획</strong>을 마련합니다.</p>
          </section>
          <section className="border-t border-white/15 bg-white/[.06] px-5 py-6 sm:px-7 sm:py-7">
            <p className="text-xs font-black tracking-[.14em] text-blue-200">교육 이수 후</p>
            <p className="mt-3 break-keep text-[16px] font-medium leading-7 text-blue-50 sm:text-[17px] sm:leading-8">교육을 이수한 <strong className="font-extrabold text-white">가족 명의의 수료증</strong>이 발급되며, 가족도 재범방지를 위해 교육에 참여하고 구체적인 관리와 지원을 준비하고 있음을 나타내는 자료로 활용할 수 있습니다.</p>
          </section>
        </div>
      </div>
    </section>

    <section className="bg-white px-4 py-14 sm:px-6"><div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
      {[['1','당사자의 위험요인 이해','사건과 문제행동을 가족의 관점에서도 정확히 이해합니다.'],['2','가족의 역할과 경계 설정','잘못을 무조건 감싸지 않으면서 변화가 지속되도록 책임 있게 지원합니다.'],['3','가족의 실제 참여자료','가족 수료증과 실천계획, 직접 작성하는 탄원서 참고자료로 가족의 참여 과정을 정리합니다.']].map(([no,title,body])=><article key={no} className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#173968] font-black text-white">{no}</span><h2 className="mt-4 text-xl font-black">{title}</h2><p className="mt-3 break-keep text-sm font-medium leading-7 text-slate-600">{body}</p></article>)}
    </div></section>

    <section id="family-courses" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="mb-8"><p className="text-sm font-black text-[#2457C5]">현재 수강 가능한 과정</p><h2 className="mt-2 text-3xl font-black">가족교육 4개 과정</h2><p className="mt-3 max-w-3xl break-keep leading-7 text-slate-600">음주운전·성범죄·디지털성범죄·폭력범죄 유형에 맞춰 가족이 재범 위험요인과 올바른 지원방법을 학습합니다. 디지털성범죄 과정은 현재 성범죄 가족교육 영상을 공통으로 사용합니다.</p></div>
      <div className="grid gap-5 lg:grid-cols-2">
        {featuredFamilyCourses.map((course) => <article key={course.key} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_14px_40px_rgba(23,57,104,.08)] sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="text-xl font-black text-[#173968]">{course.title}</h3>{!course.streamConfigured && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-800">영상 ID 입력 대기</span>}</div>
          <p className="mt-4 break-keep text-[15px] font-medium leading-7 text-slate-700">{course.description}</p>
          <ul className="mt-5 grid gap-2 text-sm font-bold text-slate-800 sm:grid-cols-2">{course.core.map((item) => <li key={item} className="flex gap-2"><span className="text-[#2457C5]">✓</span><span>{item}</span></li>)}</ul>
          {'digitalShared' in course && course.digitalShared ? <p className="mt-4 rounded-xl bg-[#EEF4FB] px-4 py-3 text-sm font-bold text-[#173968]">현재 성범죄 재범방지 가족교육과 공통 교육영상으로 진행됩니다.</p> : null}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link className="flex min-h-12 items-center justify-center rounded-xl border-2 border-[#173968] px-4 text-center font-black text-[#173968]" href={`/checkout/order?category=${course.categoryId}&productId=${course.courseId}-basic`}>기본형 {won(FAMILY_EDUCATION_PRICES.BASIC)}</Link>
            <Link className="flex min-h-12 items-center justify-center rounded-xl bg-[#173968] px-4 text-center font-black !text-white" href={`/checkout/order?category=${course.categoryId}&productId=${course.courseId}-practice`}>실천형 {won(FAMILY_EDUCATION_PRICES.PRACTICE)}</Link>
          </div>
        </article>)}
      </div>
    </section>

    <section className="bg-white px-4 py-14 sm:px-6"><div className="mx-auto max-w-6xl">
      <h2 className="text-center text-3xl font-black">39,000원 / 55,000원 과정 비교</h2>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {[{name:"가족교육 기본형", price:FAMILY_EDUCATION_PRICES.BASIC, items:familyBasicIncludes, productSuffix:"basic"},{name:"가족교육 실천형",price:FAMILY_EDUCATION_PRICES.PRACTICE,items:familyPracticeIncludes,recommended:true,productSuffix:"practice"}].map((plan)=><article key={plan.name} className={`relative flex flex-col rounded-3xl border-2 p-7 ${plan.recommended?"border-[#2457C5] bg-blue-50/50":"border-slate-200"}`}>
          {plan.recommended&&<span className="absolute right-5 top-5 rounded-full bg-[#2457C5] px-3 py-1 text-xs font-black text-white">추천</span>}<h3 className="text-xl font-black">{plan.name}</h3><p className="mt-2 text-3xl font-black text-[#173968]">{won(plan.price)}</p>
          <ul className="mt-6 space-y-3">{plan.items.map(item=><li key={item} className="flex gap-3 font-bold"><span className="text-[#2457C5]">✓</span>{item}</li>)}</ul>
          <div className="mt-auto grid gap-2 pt-7">
            {featuredFamilyCourses.map((course) => <Link key={`${course.key}-${plan.productSuffix}`} href={`/checkout/order?category=${course.categoryId}&productId=${course.courseId}-${plan.productSuffix}`} className={`flex min-h-11 items-center justify-between rounded-xl px-4 text-sm font-black transition-colors ${plan.recommended ? "bg-[#173968] !text-white hover:bg-[#2457C5]" : "border-2 border-[#173968] bg-white !text-[#173968] hover:border-[#173968] hover:bg-[#EEF4FB]"}`}><span className="break-keep">{course.title.replace(" 재범방지 가족교육", "")}</span><span className="shrink-0">선택하기 →</span></Link>)}
          </div>
        </article>)}
      </div>
    </div></section>

    <section id="family-comprehensive" className="scroll-mt-24 px-4 py-16 sm:px-6"><div className="mx-auto max-w-6xl">
      <p className="text-sm font-black text-[#2457C5]">RESET PREMIUM PROGRAM</p><h2 className="mt-2 text-3xl font-black">가족참여 심리상담 종합과정</h2>
      <p className="mt-4 text-xl font-black text-[#173968]">당사자의 변화에 가족의 실천까지 더한 통합 재범방지 프로그램</p>
      <p className="mt-3 max-w-4xl break-keep leading-7 text-slate-700">기존 219,000원 심리상담 종합과정의 당사자 교육·심화교육·심리상담·상담의견서·기관탄원서 구성에 가족의 별도 교육과 실제 참여를 더한 최상위 과정입니다. 가족은 범법행위를 무조건 감싸는 역할이 아니라, 교육대상자의 재기와 재범방지를 돕기 위해 위험요인을 이해하고 구체적인 지원계획을 함께 세웁니다.</p>
      <p className="mt-3 font-extrabold">본인의 노력뿐만 아니라 가족이 함께 재범방지를 위해 참여하고 실천하는 과정입니다. 심리상담은 서면 또는 유선 중 본인이 원하는 방식으로 진행할 수 있습니다.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {familyComprehensiveProducts.map((product) => <article key={product.id} className="flex min-w-0 flex-col rounded-2xl border-2 border-[#B7C9E5] bg-white p-5 shadow-sm sm:p-6">
          <h3 className="break-keep text-xl font-black">{product.title}</h3>
          <span className="mt-4 w-fit max-w-full rounded-full bg-[#173968] px-3 py-1 text-xs font-black !text-white">리셋재범방지교육센터 최상위 과정 · PREMIUM</span>
          <p className="mt-3 break-keep text-base font-black leading-6 text-[#5f4514]">당사자의 변화에 가족의 실천까지</p>
          <p className="mt-2 text-3xl font-black text-[#2457C5]">{won("price" in product ? product.price : FAMILY_EDUCATION_PRICES.COMPREHENSIVE)}</p>
          <p className="mt-4 break-keep text-[15px] font-semibold leading-7 text-slate-700">{"displayDescription" in product ? product.displayDescription : product.description}</p>
          <ul className="mt-5 grid gap-3 text-sm font-bold leading-6 text-slate-700">
            {product.cardIncludes.map((item) => <li key={item} className="flex min-w-0 items-start gap-2"><span className="shrink-0 text-[#2457C5]">✓</span><span className="min-w-0 break-keep">{item}</span></li>)}
          </ul>
          <p className="mt-5 break-keep rounded-xl bg-[#fffaf0] px-4 py-3 text-sm font-bold leading-6 text-[#5f4514]">당사자와 가족이 함께 재범방지를 준비하는 리셋재범방지교육센터의 최상위 과정입니다.</p>
          <Link href={`/checkout/order?category=${product.categoryId}&productId=${product.id}`} className="mt-6 flex min-h-12 items-center justify-center rounded-xl bg-[#173968] px-4 text-center font-black !text-white">가족참여 종합과정 선택하기</Link>
        </article>)}
      </div>
      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 text-sm font-medium leading-6 text-slate-600">가족 탄원서 작성 및 예시자료는 가족이 실제 경험과 교육대상자의 변화, 재범방지 노력을 바탕으로 직접 작성할 수 있도록 작성방법과 가상의 예시를 제공하는 교육용 참고자료입니다. 감형·선처 또는 법원의 판단 결과를 보장하지 않습니다.</div>
    </div></section>
  </main>;
}
