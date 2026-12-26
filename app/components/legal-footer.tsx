import Link from "next/link";
import { siteInfo } from "@/lib/site-info";

const quickLinks = [
  ["센터소개", "/about/"],
  ["회원가입", "/signup/"],
  ["전체 교육과정·교육 검색", "/courses"],
  ["음주운전 재범방지교육", "/courses/dui-prevention"],
  ["폭력범죄 재범방지교육", "/courses/violence-prevention"],
  ["도박중독 재발방지교육", "/courses/gambling-relapse-prevention"],
  ["성범죄 재범방지교육", "/courses/sexual-offense-prevention"],
  ["재발방지계획 가이드", "/guides/prevention-plan"],
  ["수용자 교육 안내", "/prison-education"],
  ["가족교육", "/family-education/"],
  ["수강후기", "/reviews/"],
  ["전문가 칼럼", "/columns/"],
  ["고객지원", "/about/#support"],
  ["수료증·이수증 발급 안내", "/education-certificates/"],
  ["발급문서 진위확인", "/verify-document/"],
  ["이용약관", "/terms"],
  ["개인정보처리방침", "/privacy-policy"],
  ["환불규정", "/refund-policy"],
  ["비즈니스 문의", "/#business-inquiry"],
] as const;

const visibleQuickLinks = process.env.RESETEDU_RELEASE_ASSET_PREFIX === "/__course-guide-release"
  ? quickLinks.filter(([, href]) => href !== "/verify-document/" && href !== "/education-certificates/")
  : quickLinks;

export default function LegalFooter() {
  return (
    <footer className="border-t border-[#d7dee8] bg-[linear-gradient(180deg,#0a1322_0%,#101a2c_100%)] text-white">
      <div className="[overflow-wrap:anywhere] mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#d7b56c]">리셋 재범방지교육센터</p>
            <h2 className="mt-3 text-2xl font-bold tracking-[-0.03em] text-white">리셋 재범방지교육센터 운영 정보</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">사건유형별 온라인 재범방지교육과 교육 수료증·재발방지계획서 등 수사기관·법원 등에 제출할 양형자료를 제공하는 교육 플랫폼입니다.</p>
            <div className="mt-5 grid gap-2 text-sm leading-7 text-slate-300 sm:grid-cols-2">
              <p><span className="font-semibold text-white">상호</span> {siteInfo.businessName}</p>
              <p><span className="font-semibold text-white">서비스명</span> {siteInfo.siteName}</p>
              <p><span className="font-semibold text-white">대표자명</span> {siteInfo.representativeName}</p>
              <p><span className="font-semibold text-white">사업자등록번호</span> {siteInfo.businessNumber}</p>
              <p><span className="font-semibold text-white">통신판매업 신고번호</span> {siteInfo.mailOrderNumber}</p>
              <p><span className="font-semibold text-white">고객센터</span> {siteInfo.supportPhone}<small className="ml-2 text-[11px] text-slate-400">(부재시 순차적으로 회신드립니다)</small></p>
              <p><span className="font-semibold text-white">E-mail</span> <a href={siteInfo.supportEmailHref} className="hover:text-white">{siteInfo.supportEmail}</a></p>
              <p className="sm:col-span-2"><span className="font-semibold text-white">사업장 주소</span> {siteInfo.address}</p>
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-[#f1d59c]">바로가기</p>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-3 text-sm font-bold text-white">
              {visibleQuickLinks.map(([label, href]) => (
                <Link key={href + label} href={href} className="transition hover:text-[#f1d59c]">{label}</Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-5 text-sm text-slate-400">
          © 2026 리셋 재범방지교육센터. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
