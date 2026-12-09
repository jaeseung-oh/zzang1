// Search metadata for columns: Naver Search Advisor and Google show about 40 title
// and 80 description characters. column.description stays the in-page summary.
// Kept in code by slug so a stored column row cannot bring back a long description.
export const columnSeo: Record<string, { title?: string; description: string }> = {
  "what-is-recidivism-prevention-education": { title: "재범방지교육이란? 대상·이수방법·의무교육 차이 | 리셋재범방지교육센터", description: "재범방지교육의 뜻과 대상, 온라인 이수방법, 법원 수강명령·특별교통안전 의무교육과의 차이를 정리했습니다." },
  "importance-of-recidivism-prevention-education": { title: "재범방지교육, 어떤 교육을 받느냐가 중요한 이유 | 리셋재범방지교육센터", description: "재범방지교육은 수료증보다 진지한 반성과 교육 전후의 변화가 중요합니다. 교육과 양형자료 준비에 필요한 기준을 정리했습니다." },
  "sentencing-materials-guide": { description: "반성문, 처벌불원서·합의서, 형사공탁, 탄원서, 재범방지교육 수료증까지 형사재판 양형자료의 종류와 준비 순서를 정리했습니다." },
  "gambling-cognitive-distortions-relapse-prevention": { description: "통제 착각, 도박사의 오류, 손실 추격 등 도박중독 인지왜곡 6가지와 재발방지 실천방법, 1336 상담 이용법을 안내합니다." },
  "drug-relapse-prevention-plan": { description: "마약중독 재발방지계획서 작성방법. 고위험 상황과 갈망 대처, 연락처·환경 정리, 1342 상담 등 재활자원 활용을 정리했습니다." },
  "inmate-sentencing-materials": { description: "구치소·교도소 수용 중 양형자료 준비방법. 서면 재범방지교육, 반성문·재발방지계획서, 가족 대리신청과 탄원서를 정리했습니다." },
  "certificate-issuance-and-submission": { description: "재범방지교육 수료증 발급 조건과 과정별 발급자료, PDF 저장·인쇄, 발급번호 진위확인과 제출 전 확인사항을 안내합니다." },
  "family-application-for-inmates": { description: "수용자 재범방지교육을 가족·변호인이 대리신청하는 방법과 진행 순서, 교정시설 우편·반입 규정, 반송 시 환불을 안내합니다." },
  "legal-compliance-education": { description: "준법의식 교육의 의미와 교육 내용, 단독 과정과 심화이수과정 포함 이수방법, 발급자료를 안내합니다." },
  "dui-relapse-prevention-plan": { description: "음주운전 재발방지계획서에 쓸 내용과 반성문과의 차이, 발생 원인 분석, 구체적인 실천계획과 작성 예시를 안내합니다." },
};

export function getColumnSeo(column: { slug: string; seoTitle: string; description: string }) {
  const seo = columnSeo[column.slug];
  return { title: seo?.title ?? column.seoTitle, description: seo?.description ?? column.description };
}
