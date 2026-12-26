import { LineIcon } from "./line-icon";

const services = [
  ["결제 후 바로", "온라인 교육 수강"],
  ["교육이수 후", "발급 대상 서류 즉시 출력"],
  ["PDF 저장", "편리한 양형자료 제출"],
  ["온라인", "발급서류 진위확인"],
] as const;

const features = [
  ["book", "사건유형별 전문교육", "사건의 특성과 재범 위험요인을 반영한 전문교육을 통해 자신의 행동을 돌아보고 구체적인 재범방지 방법을 학습합니다."],
  ["files", "A4 약 3장 분량의 교육이수상세내역서", "단순한 수료증을 넘어 실제 학습한 교육내용과 교육이수 기록을 구체적으로 정리하여 양형자료로 활용할 수 있도록 제공합니다."],
  ["filePen", "체계적인 양형자료", "재발방지계획서, 실천계획서, 서약서, 반성문 작성 참고자료 및 교육소감문 등을 통해 자기성찰과 재범방지 노력을 체계적으로 정리할 수 있도록 지원합니다."],
  ["message", "개인별 맞춤형 전문 심리상담", "개인의 상황과 심리적 특성, 자기성찰 및 재범방지 노력을 반영한 상담자료를 제공하여 충실한 양형자료 준비를 지원합니다."],
] as const;

const documents = [
  ["certificate", "재범방지교육 수료증", "/images/수료증 최신샘플.png", "기본 수료과정 제공"],
  ["record", "교육이수상세내역서", "/images/course-samples/dui-prevention-detail.webp", "심화이수·심리상담 종합과정 제공"],
  ["counseling", "심리상담의견서", "/images/심리상담의견서 샘플.png", "심리상담 종합과정 제공"],
] as const;

const steps = [
  ["교육 선택", "내 사건에 맞는 전문 교육과정 선택"],
  ["결제 및 수강", "결제 완료 후 바로 온라인 교육 수강"],
  ["교육이수", "교육 수강 및 과정별 이수요건 충족"],
  ["양형자료 발급", "자동 발급 대상 서류 즉시 출력 및 PDF 저장"],
] as const;

export default function CoursePremiumContent() {
  return (
    <div className="course-premium">
      <section className="course-premium-panel course-premium-dark">
        <p className="course-premium-eyebrow">RESET PREMIUM EDUCATION</p>
        <h2>양형자료의 가치는 서류의 양이 아니라 변화의 내용입니다.</h2>
        <p>단순한 교육이수와 수료증 발급을 넘어, 자신의 잘못을 돌아보고 재범방지를 위한 구체적인 노력을 충실하게 준비할 수 있도록 지원합니다.</p>
        <ul className="course-premium-services">
          {services.map(([title, description]) => (
            <li key={title}><strong>{title}</strong><span>{description}</span></li>
          ))}
        </ul>
      </section>

      <section className="course-premium-panel">
        <p className="course-premium-eyebrow">WHY RESET?</p>
        <h2>양형자료의 핵심은 반성의 깊이와 구체적인 재범방지 노력입니다.</h2>
        <p>자신의 잘못을 얼마나 깊이 반성하고 있으며, 재범방지를 위해 어떠한 구체적인 노력을 기울이고 있는지를 충실하게 보여주는 것이 중요합니다.</p>
        <p>리셋재범방지교육센터는 단순한 교육이수와 수료증 발급에 그치지 않습니다. 교육 전후의 책임 인식, 반성의 깊이, 재범 위험요인에 대한 이해, 구체적인 재범방지 노력 및 실천계획이 양형자료에 충실하게 담길 수 있도록 전문적인 교육과 체계적인 작성자료를 제공합니다.</p>
        <p className="course-premium-emphasis">진정성 있는 반성과 실질적인 재범방지 노력을 설득력 있는 양형자료로 준비하는 것, 이것이 리셋의 핵심 경쟁력입니다.</p>
      </section>

      <section className="course-premium-panel">
        <h2>전문 교육서비스 특징</h2>
        <div className="course-premium-features">
          {features.map(([icon, title, description]) => (
            <article key={title}>
              <span className="course-premium-icon"><LineIcon name={icon} /></span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
        <p className="course-premium-note">교육이수상세내역서는 심화이수과정과 심리상담 종합과정에 포함됩니다. 전문 심리상담 및 상담자료는 심리상담 종합과정에서 제공됩니다. 그 밖의 자료는 교육과정 및 상품별 제공 조건에 따릅니다.</p>
      </section>

      <section className="course-premium-panel">
        <h2>결제 전, 실제 제공자료를 확인하세요.</h2>
        <div className="course-premium-documents">
          {documents.map(([id, title, src, tier]) => (
            <article key={id}>
              <button type="button" popoverTarget={`course-sample-${id}`} aria-label={`${title} 크게 보기`}>
                <img src={encodeURI(src)} alt={`${title} 공개 예시`} loading="lazy" decoding="async" />
                <span>크게 보기</span>
              </button>
              <h3>{title}</h3>
              <p>{tier}</p>
              <div className="course-premium-preview" id={`course-sample-${id}`} popover="auto" role="dialog" aria-label={`${title} 확대 보기`}>
                <div>
                  <h3>{title}</h3>
                  <button type="button" popoverTarget={`course-sample-${id}`} popoverTargetAction="hide" aria-label="확대 보기 닫기">×</button>
                </div>
                <img src={encodeURI(src)} alt={`${title} 확대 예시`} loading="lazy" decoding="async" />
              </div>
            </article>
          ))}
        </div>
        <p className="course-premium-note">※ 제공자료의 종류 및 발급 조건은 선택한 교육과정에 따라 상이합니다.</p>
      </section>

      <section className="course-premium-panel">
        <h2>신속한 수강부터 양형자료 발급까지</h2>
        <ol className="course-premium-steps">
          {steps.map(([title, description], index) => (
            <li key={title}><span>{`STEP 0${index + 1}`}</span><h3>{title}</h3><p>{description}</p></li>
          ))}
        </ol>
        <p className="course-premium-note">이수요건 충족 후 자동 발급 대상 양형자료는 즉시 출력 및 PDF 저장이 가능합니다. 상담 및 별도 검토가 필요한 자료는 해당 절차 완료 후 제공됩니다.</p>
      </section>

      <section className="course-premium-panel course-premium-dark">
        <h2>신속한 교육이수, 충실한 양형자료 준비.</h2>
        <p>지금 내 사건에 맞는 전문 재범방지교육을 시작하세요.</p>
        <a className="course-premium-cta" href="#pick">교육과정 선택하기</a>
      </section>
    </div>
  );
}
