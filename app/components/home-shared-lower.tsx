import type { ReactNode } from "react";
import FaqAccordion from "@/app/components/faq-accordion";
import { HOME_FAQ_PRIMARY_COUNT, HOME_FAQ_SUBTITLE, HOME_FAQ_TITLE, type FaqItem } from "@/lib/faq/faq-content";

// Home sections that used to be rendered twice (once in the mobile tree, once in
// the desktop tree, one of them hidden with CSS). They are rendered once here and
// laid out responsively, so the HTML holds each review list, column list and FAQ
// a single time. Mobile-only and desktop-only blocks keep their own breakpoint class.
export default function HomeSharedLower({
  faqs,
  operatorInfo,
  supportEmailHref,
  supportEmail,
  supportPhoneHref,
  supportPhone,
  columns,
  children,
}: {
  faqs: readonly FaqItem[];
  operatorInfo: readonly (readonly [string, string])[];
  supportEmailHref: string;
  supportEmail: string;
  supportPhoneHref: string;
  supportPhone: string;
  columns?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="home-reskin home-reskin-shared keep-korean bg-white pb-[calc(80px+env(safe-area-inset-bottom))] text-slate-950 md:bg-[#f7f4ee] md:pb-0">
      {children}
      {columns}

      <section className="bg-white px-4 py-8 md:hidden">
        <div className="mx-auto max-w-[430px]">
          <a
            href={supportEmailHref}
            className="flex min-h-[86px] items-center gap-3 rounded-[14px] border border-[#D5DFE9] bg-[#E8EEF5] p-4"
          >
            <span className="min-w-0">
              <strong className="block text-sm font-black text-[#16243A]">
                기관·기업·법무법인 제휴 문의
              </strong>
              <span className="mt-1 block text-xs text-[#627188]">
                단체교육 및 교육서비스 협업을 안내합니다.
              </span>
            </span>
            <span
              className="ml-auto shrink-0 text-xl font-black text-[#23476C]"
              aria-hidden="true"
            >
              ↗
            </span>
          </a>
        </div>
      </section>

      <section className="home-shared-faq bg-[#F7F9FC] px-5 py-12 md:bg-[#F5F7FA] md:px-6 md:py-16 lg:px-8" aria-labelledby="home-faq">
        <div className="mx-auto max-w-[430px] md:grid md:max-w-7xl md:gap-6 lg:grid-cols-[.45fr_.55fr]">
          <article className="hidden rounded-2xl border border-[#DFE5EC] bg-white p-6 md:block">
            <h2 className="text-2xl font-black text-[#16243A]">
              운영기관 및 고객지원
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#627188]">
              리셋 재범방지교육센터는 보듬심리상담센터가 운영하는 민간 온라인
              재범방지교육 서비스입니다.
            </p>
            <dl className="mt-5 divide-y divide-[#DFE5EC]">
              {operatorInfo.map(([label, value]) => (
                <div
                  key={label}
                  className="grid grid-cols-[145px_1fr] gap-4 py-3 text-sm"
                >
                  <dt className="font-bold text-[#627188]">{label}</dt>
                  <dd className="break-keep font-semibold text-[#16243A]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
          <div className="md:rounded-2xl md:border md:border-[#DFE5EC] md:bg-white md:p-6">
            <h2 id="home-faq" className="break-keep text-[22px] font-black leading-8 tracking-[-.02em] text-[#102A43] md:text-2xl md:leading-normal md:tracking-normal md:text-[#16243A]">
              {HOME_FAQ_TITLE}
            </h2>
            <p className="mt-2 break-keep text-sm font-semibold leading-6 text-slate-600 md:font-normal md:text-[#627188]">{HOME_FAQ_SUBTITLE}</p>
            <div className="mt-6 md:mt-5">
              <FaqAccordion items={faqs} primaryCount={HOME_FAQ_PRIMARY_COUNT} />
            </div>
          </div>
        </div>
      </section>

      <section className="hidden bg-white px-6 py-16 md:block lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-7 rounded-[18px] bg-[#172B45] p-8 text-white lg:grid-cols-[1fr_300px] lg:items-center">
          <div>
            <h2
              className="text-2xl font-black !text-[#FACC15]"
              style={{ color: "#FACC15" }}
            >
              기관·기업·법무법인 제휴 및 비즈니스 문의
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
              기관·기업·법무법인·변호사사무실을 대상으로 단체교육 및 교육서비스
              협업 문의를 받고 있습니다.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                "단체교육",
                "교육서비스 제휴",
                "의뢰인 교육 연계",
                "기타 비즈니스 협업",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-bold text-slate-200"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div>
            <a
              href={supportEmailHref}
              className="block text-sm font-bold !text-white"
            >
              {supportEmail}
            </a>
            <a
              href={supportPhoneHref}
              className="mt-2 block text-sm font-bold !text-white"
            >
              {supportPhone}
            </a>
            <a
              href={supportEmailHref}
              className="mt-5 flex min-h-[50px] items-center justify-center rounded-xl bg-[#D4B174] px-5 text-sm font-black !text-[#0B172A]"
            >
              비즈니스 문의하기
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
