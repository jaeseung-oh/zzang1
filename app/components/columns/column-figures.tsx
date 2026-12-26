// Figures for built-in columns, referenced from a column body as [[figure:name]].
// Charts and diagrams are HTML so their text is in the static page; illustrations are
// self-made SVG files under public/images/columns/.

const imageBase = "/images/columns/dui-plan/";
const captionClass = "mt-3 break-keep text-[15px] leading-7 text-slate-600";

function Illustration({ file, alt, label, width = 480, height = 320 }: { file: string; alt: string; label?: string; width?: number; height?: number }) {
  return (
    <div>
      <img src={imageBase + file} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="block h-auto w-full rounded-sm border border-slate-200" />
      {label && <p className="mt-2 break-keep text-center text-[15px] font-semibold text-[#173968]">{label}</p>}
    </div>
  );
}

const reasons = [
  { label: "대리운전 또는 대중교통 부재", value: 20.7 },
  { label: "시간이 지나 술이 깼다고 판단", value: 20.4 },
  { label: "집과의 이동 거리 문제", value: 18.1 },
];
const axisMax = 25;

function ReasonsChart() {
  return (
    <figure className="column-figure my-9" aria-labelledby="dui-reasons-title">
      <p id="dui-reasons-title" className="mb-1 break-keep text-[17px] font-bold text-[#173968]">음주운전을 하게 된 이유 (상위 3개 응답)</p>
      <p className="mb-5 text-[15px] text-slate-600">음주운전 교통안전교육 수강생 1,518명 응답, 단위 %</p>
      <dl className="space-y-5" data-chart="dui-reasons">
        {reasons.map(({ label, value }) => (
          <div key={label}>
            <dt className="mb-2 break-keep text-[16px] text-slate-800">{label}</dt>
            <dd className="flex items-center gap-3">
              <span className="relative block h-7 flex-1 bg-slate-100" aria-hidden="true">
                {[5, 10, 15, 20].map((tick) => <span key={tick} className="absolute inset-y-0 w-px bg-white" style={{ left: (tick / axisMax) * 100 + "%" }} />)}
                <span data-value={value} className="absolute inset-y-0 left-0 bg-[#2457C5]" style={{ width: (value / axisMax) * 100 + "%" }} />
              </span>
              <span className="w-14 shrink-0 text-right text-[17px] font-bold tabular-nums text-[#173968]">{value.toFixed(1)}%</span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="mr-[4.25rem] mt-2 flex justify-between text-xs text-slate-500" aria-hidden="true">
        {[0, 5, 10, 15, 20, 25].map((tick) => <span key={tick}>{tick}</span>)}
      </div>
      <figcaption className={captionClass + " border-t border-slate-200 pt-3"}>
        출처: 한국도로교통공단 음주운전 교통안전교육 수강생 설문조사(2025년 3월 실시, 2025년 4월 18일 발표). 상위 3개 응답 기준.
        조사 대상은 전체 국민이 아니라 음주운전 교통안전교육 수강생입니다.{" "}
        <a className="underline" href="https://www.yna.co.kr/view/AKR20250418032400062" target="_blank" rel="noopener noreferrer">연합뉴스</a>
        {" · "}
        <a className="underline" href="https://mobile.newsis.com/view/NISX20250418_0003144367" target="_blank" rel="noopener noreferrer">뉴시스</a>
      </figcaption>
    </figure>
  );
}

const steps = [
  ["행동 원인 분석", "나는 왜 잘못된 판단을 내렸는가?"],
  ["고위험 상황 파악", "어떤 상황에서 다시 위험해질 수 있는가?"],
  ["구체적인 행동계획", "음주와 운전을 어떻게 분리할 것인가?"],
  ["환경 및 생활습관 개선", "위험한 상황을 어떻게 줄일 것인가?"],
  ["지속적인 자기점검", "변화된 행동을 어떻게 유지할 것인가?"],
];

function PlanSteps() {
  return (
    <figure className="column-figure my-9" aria-labelledby="plan-steps-title">
      <p id="plan-steps-title" className="mb-5 text-[17px] font-bold text-[#173968]">재발방지계획 수립 5단계</p>
      <ol className="plan-steps relative grid gap-0 md:grid-cols-5 md:gap-3">
        {steps.map(([title, question], index) => (
          <li key={title} className="relative flex gap-4 pb-6 md:block md:pb-0">
            {index < steps.length - 1 && <span aria-hidden="true" className="absolute left-[21px] top-11 bottom-0 w-0.5 bg-[#C9D5EA] md:left-11 md:right-[-0.75rem] md:top-[21px] md:bottom-auto md:h-0.5 md:w-auto" />}
            <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#173968] bg-white text-[15px] font-bold text-[#173968]">{String(index + 1).padStart(2, "0")}</span>
            <span className="block md:mt-4">
              <strong className="block break-keep text-[17px] text-[#173968]">{title}</strong>
              <span className="mt-1 block break-keep text-[15px] leading-6 text-slate-600">{question}</span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

// Real document samples (admin preview copies: placeholder names, PREVIEW issue numbers).
const documentBase = "/images/columns/documents/";
const documentSets: Record<string, { items: { file: string; label: string; width: number; height: number }[]; caption: string }> = {
  "doc-online-set": {
    items: [
      { file: "completion-certificate.webp", label: "재범방지교육 수료증", width: 600, height: 844 },
      { file: "cbt-certificate.webp", label: "인지행동기반 재발방지교육 이수증", width: 502, height: 726 },
      { file: "/images/course-samples/dui-prevention-detail.webp", label: "교육이수 상세내역서", width: 720, height: 1018 },
    ],
    caption: "온라인 과정 발급자료 견본입니다. 실제 문서에는 수강생 본인의 정보, 수료일자와 고유 발급번호가 표시됩니다.",
  },
  "doc-counseling-set": {
    items: [
      { file: "counseling-opinion.webp", label: "심리상담의견서", width: 497, height: 727 },
      { file: "petition.webp", label: "기관 탄원서", width: 487, height: 692 },
    ],
    caption: "심리상담 종합과정 발급자료 양식 견본입니다. 실제 문서는 상담 내용과 확인된 사실을 바탕으로 개별 작성됩니다.",
  },
  "doc-legal-compliance": {
    items: [
      { file: "legal-compliance-certificate.webp", label: "준법의식 교육 수료증", width: 572, height: 832 },
      { file: "/images/course-samples/legal-compliance-awareness-detail.webp", label: "교육이수 상세내역서", width: 720, height: 1018 },
    ],
    caption: "준법의식 교육 수료증과 교육이수 상세내역서 견본입니다. 상세내역서에는 수강한 과정의 주요 교육내용이 정리됩니다.",
  },
  "doc-reflection-essay": {
    items: [{ file: "reflection-essay.webp", label: "교육소감문 작성 안내와 예시", width: 600, height: 748 }],
    caption: "교육소감문 작성자료 견본입니다. 예시문을 그대로 옮기지 않고 교육에서 알게 된 점과 본인의 실천계획을 직접 쓰도록 안내합니다.",
  },
  "doc-prison-workbook": {
    items: [{ file: "prison-workbook.webp", label: "수용자 교육 워크북", width: 482, height: 677 }],
    caption: "센터가 자체 개발한 수용자 교육 워크북 표지입니다. 수용자는 사건유형별 교재와 워크북으로 학습하고 작성자료를 직접 씁니다.",
  },
};

function DocumentSamples({ name }: { name: string }) {
  const set = documentSets[name];
  const columns = set.items.length === 3 ? "grid-cols-3" : set.items.length === 2 ? "grid-cols-2" : "mx-auto max-w-[320px] grid-cols-1";
  return (
    <figure className="column-figure my-9 rounded-xl bg-[#F5F7FA] p-4 sm:p-6">
      <div className={`grid gap-3 sm:gap-6 ${columns}`}>
        {set.items.map((item) => (
          <div key={item.file}>
            <div className="relative">
              <img src={item.file.startsWith("/") ? item.file : documentBase + item.file} alt={`${item.label} 견본`} width={item.width} height={item.height} loading="lazy" decoding="async" className="block h-auto w-full rounded-sm border border-slate-200 bg-white shadow-sm" />
              <span className="absolute left-2 top-2 rounded bg-[#173968] px-1.5 py-0.5 text-[11px] font-bold text-white sm:text-xs">견본</span>
            </div>
            <p className="mt-2 break-keep text-center text-[13px] font-semibold leading-5 text-[#173968] sm:text-[15px]">{item.label}</p>
          </div>
        ))}
      </div>
      <figcaption className={captionClass}>{set.caption}</figcaption>
    </figure>
  );
}

export function ColumnFigure({ name }: { name: string }) {
  if (documentSets[name]) return <DocumentSamples name={name} />;
  if (name === "dui-reasons") return <ReasonsChart />;
  if (name === "plan-steps") return <PlanSteps />;
  if (name === "letter-vs-plan") {
    return (
      <figure className="column-figure my-9">
        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          <Illustration file="letter.svg" alt="자필 반성문을 작성하는 모습" label="반성문" />
          <Illustration file="plan.svg" alt="일정표에 실천계획을 작성하는 모습" label="재발방지계획서" />
        </div>
        <figcaption className={captionClass}>반성문은 과거의 행동과 결과를 돌아보고, 재발방지계획서는 앞으로의 행동 변화와 예방계획을 담습니다.</figcaption>
      </figure>
    );
  }
  if (name === "prevention-methods") {
    return (
      <figure className="column-figure my-9">
        <div className="grid gap-4 sm:grid-cols-3">
          <Illustration file="keys.svg" alt="술자리에 가기 전 자동차 열쇠를 집에 두는 모습" label="열쇠는 집에" />
          <Illustration file="taxi.svg" alt="택시를 이용해 귀가하는 모습" label="택시로 귀가" />
          <Illustration file="transit.svg" alt="버스와 지하철을 이용하는 모습" label="버스·지하철 이용" />
        </div>
        <figcaption className={captionClass}>음주가 예정된 날에는 차량을 집에 두고, 귀가 수단을 미리 정해 둡니다.</figcaption>
      </figure>
    );
  }
  if (name === "hangover-morning") {
    return (
      <figure className="column-figure my-9">
        <Illustration file="morning.svg" alt="이른 아침 주차장에 세워 둔 차량과 대중교통으로 출근하는 모습" width={960} height={400} />
        <figcaption className={captionClass}>음주 다음 날에는 차량을 두고 대중교통으로 이동하는 계획을 함께 세워 둡니다.</figcaption>
      </figure>
    );
  }
  return null;
}
