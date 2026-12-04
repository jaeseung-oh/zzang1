import { siteInfo } from "@/lib/site-info";

export default function BusinessInquiry() {
  return (
    <section id="business-inquiry" className="border-t border-slate-200 bg-[#f4f7fb] px-4 py-14 sm:px-6 md:py-20 lg:px-8">
      <div className="mx-auto max-w-5xl rounded-[1.5rem] border border-[#d7dee8] bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.07)] sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#9c7b3b]">Business Inquiry</p>
        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <h2 className="text-2xl font-black tracking-[-0.03em] text-slate-950 sm:text-3xl">기관·기업·<strong className="font-black text-[#173968]">법무법인 제휴</strong> 및 비즈니스 문의</h2>
            <div className="mt-5 space-y-3 break-keep text-sm leading-7 text-slate-700 sm:text-base">
              <p>리셋 재범방지교육센터의 교육서비스와 관련하여<br className="hidden sm:block" /> 기관·기업·법무법인·변호사사무실 대상 제휴 및 협업 문의, 단체교육, 의뢰인 교육 연계 및 기타 비즈니스 문의를 받고 있습니다.</p>
              <p>재범방지교육, 양형자료 준비, 의뢰인 교육 연계 등과 관련하여<br className="hidden sm:block" /> 협업 또는 별도 문의사항이 있으신 기관·기업·법무법인·변호사사무실에서는 아래 연락처를 통해 편하게 문의해 주세요.</p>
            </div>
            <div className="mt-5 flex flex-col gap-1 text-sm font-bold text-slate-800 sm:flex-row sm:gap-6 sm:text-base">
              <a href={siteInfo.supportEmailHref} className="hover:text-[#173968]">E-mail. {siteInfo.supportEmail}</a>
              <a href={siteInfo.supportPhoneHref} className="hover:text-[#173968]">Tel. {siteInfo.supportPhone}</a>
            </div>
          </div>
          <a href={siteInfo.supportEmailHref} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#10213f] px-6 text-sm font-black !text-white transition hover:bg-[#173968] hover:!text-white sm:text-base">비즈니스 문의하기</a>
        </div>
      </div>
    </section>
  );
}
