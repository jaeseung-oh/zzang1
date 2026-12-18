// Intro of the home "사건유형별 온라인 재범방지교육" course grid (PC and mobile). The H2 stays with
// each grid; this block holds the lead line, the description and three service points.
// Claims are limited to confirmed facts (docs/seo/SEO_GUIDE.md): no promised case outcome, no
// legal obligation, certificates only after the completion conditions are met, and counseling and
// documents depend on the course the member applies for.
export const homeCourseIntroLead = "반성과 재범방지 의지, 구체적인 실천으로 보여주세요.";

export function homeCourseIntroBody(courseCount: number) {
  return `경찰조사부터 검찰처분, 재판까지. ${courseCount}개 사건유형별 전문 재범방지교육과 교육수료증, 재발방지계획서, 심리상담 등 체계적인 양형자료 준비를 함께합니다.`;
}

export const homeCourseIntroPoints = [
  "24시간 온라인 수강",
  "교육 수료조건 충족 시 수료증 즉시 발급",
  "경찰·검찰·법원 제출용 자료 준비",
] as const;

export const homeCourseIntroNote = "심리상담과 제공자료는 신청한 교육과정에 따라 다릅니다.";

function CheckIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 10.5 3.2 3.2L15 7" />
    </svg>
  );
}

export default function HomeCourseIntro({ courseCount, variant }: { courseCount: number; variant: "desktop" | "mobile" }) {
  if (variant === "mobile") {
    return (
      <div className="keep-korean mt-2">
        <p className="break-keep text-[17px] font-black leading-7 tracking-[-0.02em] text-[#173968]">{homeCourseIntroLead}</p>
        <p className="mt-1.5 break-keep text-[15px] leading-6 text-[#3f4f66]">{homeCourseIntroBody(courseCount)}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="서비스 특징">
          {homeCourseIntroPoints.map((point) => (
            <li key={point} className="inline-flex items-center gap-1 rounded-full border border-[#C9D6E6] bg-white px-2.5 py-1 text-[13px] font-bold leading-5 text-[#173968]">
              <CheckIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="break-keep">{point}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 break-keep text-xs leading-5 text-[#627188]">{homeCourseIntroNote}</p>
      </div>
    );
  }
  return (
    <div className="keep-korean mt-4">
      <p className="break-keep text-[22px] font-black leading-8 tracking-[-0.02em] text-[#173968] lg:text-2xl lg:leading-9">{homeCourseIntroLead}</p>
      <p className="mt-2 break-keep text-[17px] leading-8 text-slate-700 sm:text-lg">{homeCourseIntroBody(courseCount)}</p>
      <ul className="mt-4 flex flex-wrap gap-2" aria-label="서비스 특징">
        {homeCourseIntroPoints.map((point) => (
          <li key={point} className="inline-flex items-center gap-1.5 rounded-full border border-[#C9D6E6] bg-white px-3.5 py-1.5 text-[15px] font-bold leading-6 text-[#173968]">
            <CheckIcon className="h-4 w-4 shrink-0" />
            <span className="break-keep">{point}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 break-keep text-sm leading-6 text-slate-500">{homeCourseIntroNote}</p>
    </div>
  );
}
