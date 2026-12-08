import {
  duiCbtAdvancedApplicationProduct,
  duiDocumentsApplicationProduct,
  getApplicationCategory,
  type ApplicationProduct,
} from "@/lib/course/application-products";
import { DAILY_REFLECTION_FAQS } from "@/lib/course/daily-reflection-marketing";

export type CourseCategory = {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  navTitle: string;
  summary: string;
  description: string;
  heroLabel: string;
  targetAudience: string;
  whyNeeded: string[];
  learningPoints: string[];
  tags: string[];
  basicProductId: string;
  advancedProductId: string;
  certificateTitle: string;
  availableDocuments: string[];
  imageAlt: string;
  seo: {
    title: string;
    description: string;
  };
};

export const platformCourseCategories: CourseCategory[] = [
  {
    id: "dui",
    slug: "dui-prevention",
    title: "음주운전 재범방지교육",
    shortTitle: "음주운전",
    navTitle: "음주운전 재범방지",
    summary:
      "음주운전의 위험성과 반복 원인을 이해하고, 음주 상황과 운전을 분리하기 위한 구체적인 생활 규칙을 학습하는 온라인 재범방지교육입니다.",
    description:
      "음주운전의 재발을 막기 위해서는 단순한 다짐보다 음주습관과 운전 위험상황을 점검하고, 실제 생활에서 지킬 수 있는 재발방지 계획을 세우는 과정이 필요합니다.",
    heroLabel: "음주운전 재범방지 교육",
    targetAudience: "음주운전 사건 이후 재범방지교육이 필요한 분",
    whyNeeded: [
      "음주·운전 습관 점검",
      "숙취운전 등 재범 위험상황 이해",
      "구체적인 재발방지 행동계획 수립",
    ],
    learningPoints: [
      "음주운전이 개인과 타인에게 미치는 영향",
      "음주운전이 반복되는 심리와 상황",
      "음주 예정일 차량 이용 차단",
      "대리운전·택시·대중교통 이용 계획",
      "다음 날 숙취 운전 예방",
      "가족 또는 지인과의 차량 열쇠 관리",
      "음주 및 운전 습관 점검",
    ],
    tags: ["음주 관리", "운전 차단", "재발 방지 계획"],
    basicProductId: "dui-cbt-basic",
    advancedProductId: "dui-cbt-advanced",
    certificateTitle: "음주운전 재범방지교육 수료증",
    availableDocuments: [
      "음주운전 재범방지교육 수료증",
      "재발방지계획서",
      "음주예방실천계획서",
      "음주운전 재발방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "온라인 강의와 재발방지 자료를 함께 확인하는 교육 화면",
    seo: {
      title: "음주운전 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "음주운전의 위험성과 반복 원인을 이해하고 구체적인 재발 방지 행동을 학습하는 온라인 재범방지교육입니다.",
    },
  },
  {
    id: "fraud-prevention",
    slug: "fraud-prevention",
    title: "사기 재범방지교육",
    shortTitle: "사기",
    navTitle: "사기 재범방지",
    summary:
      "거래와 금전 관계에서 반복된 판단 오류와 책임 회피 사고를 점검하고, 같은 문제를 반복하지 않기 위한 구체적인 실천계획을 수립하는 온라인 교육입니다.",
    description:
      "사기 사건 이후 교육 수료증과 재범방지계획, 실천계획, 서약서를 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "사기 재범방지교육",
    targetAudience:
      "사기 사건 이후 금전 거래, 설명 의무, 문서 작성과 약속 이행 과정을 점검하고 재범방지 노력을 구체적으로 정리하려는 사람",
    whyNeeded: [
      "금전 압박 상황에서 무리한 약속을 반복하는 문제",
      "상대방에게 중요한 정보를 충분히 설명하지 않는 습관",
      "변제 가능성과 사업 전망을 낙관적으로 해석하는 경향",
      "문서와 계좌, 연락 기록 관리 부족",
      "피해 회복과 재발 방지를 위한 구체적인 행동 기준 필요",
    ],
    learningPoints: [
      "사기 범죄의 책임 구조와 피해 영향 이해",
      "금전 거래 전 설명·고지·확인 의무 점검",
      "무리한 약속과 자기합리화 사고 파악",
      "거래 기록과 문서 관리 기준 세우기",
      "피해 회복을 위한 현실적인 이행 계획",
      "재범 위험 상황에서 거래를 멈추는 기준",
      "가족·전문가·조력자에게 확인받는 의사결정 구조",
    ],
    tags: ["거래 책임", "문서 관리", "재범 방지 계획"],
    basicProductId: "fraud-basic",
    advancedProductId: "fraud-advanced",
    certificateTitle: "사기 재범방지교육 수료증",
    availableDocuments: [
      "사기 재범방지교육 수료증",
      "사기범죄 재범방지계획서",
      "사기범죄 예방 실천계획서",
      "사기범죄 재범방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "계약서와 거래 기록을 점검하는 온라인 교육 화면",
    seo: {
      title: "사기 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "사기 사건 이후 거래 책임과 재범 위험요인을 점검하고 재범방지계획을 정리하는 온라인 교육입니다.",
    },
  },
  {
    id: "violence-prevention",
    slug: "violence-prevention",
    title: "폭력범죄 재범방지교육",
    shortTitle: "폭력범죄",
    navTitle: "폭력범죄 재범방지",
    summary:
      "분노와 충동이 폭력 행동으로 이어지는 과정을 이해하고, 갈등 상황에서 행동을 멈추고 안전한 대처를 선택하는 방법을 학습하는 온라인 교육입니다.",
    description:
      "폭력 사건 이후 교육 수료증과 재범방지 노력을 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "폭력범죄 재범방지교육",
    targetAudience:
      "폭력 사건 이후 분노와 충동의 원인을 이해하고, 비슷한 상황에서 폭력 행동을 반복하지 않기 위한 구체적인 대처 방법을 배우려는 사람",
    whyNeeded: [
      "폭력 직전의 감정과 신체 반응을 알아차리기 어려움",
      "상대의 행동을 공격적으로 해석하는 경향",
      "자존심과 체면 때문에 갈등이 확대되는 상황",
      "음주 후 충동과 공격성 증가",
      "갈등을 안전하게 종료하는 행동 기술 부족",
    ],
    learningPoints: [
      "신체적·언어적·심리적 폭력의 이해",
      "폭력이 피해자와 가족에게 미치는 영향",
      "폭력 행동으로 이어지는 감정·생각·신체 반응",
      "적대적 해석과 인지 왜곡 점검",
      "분노와 충동의 초기 신호",
      "STOP 행동 기술",
      "거리 두기와 타임아웃",
      "비폭력적 의사표현",
      "생활 관리와 위험 상황 차단",
      "피해자에 대한 2차 가해 예방",
    ],
    tags: ["분노 조절", "충동 관리", "갈등 대처"],
    basicProductId: "violence-basic",
    advancedProductId: "violence-advanced",
    certificateTitle: "폭력범죄 재범방지교육 수료증",
    availableDocuments: [
      "폭력범죄 재범방지교육 수료증",
      "폭력범죄 재범방지계획서",
      "폭력예방 실천계획서",
      "폭력범죄 재범방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
    ],
    imageAlt: "갈등 상황에서 멈춤과 거리 두기를 상징하는 교육 화면",
    seo: {
      title: "폭력범죄 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "분노와 충동, 폭력 위험 신호를 이해하고 갈등 상황에서 행동을 멈추는 방법을 배우는 온라인 교육입니다.",
    },
  },
  {
    id: "gambling-relapse-prevention",
    slug: "gambling-relapse-prevention",
    title: "도박중독 재발방지교육",
    shortTitle: "도박중독",
    navTitle: "도박중독 재발방지",
    summary:
      "도박을 반복하게 만드는 보상 기대와 손실 추격 심리를 이해하고, 돈·시간·휴대폰·관계를 관리하는 재발 방지 방법을 학습하는 온라인 교육입니다.",
    description:
      "도박 문제 이후 교육 수료증과 생활 관리 계획을 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "도박중독 재발방지교육",
    targetAudience:
      "도박 문제로 경제적·관계적 어려움을 경험했거나, 반복되는 도박 행동을 멈추기 위한 구체적인 생활 관리 방법을 배우려는 사람",
    whyNeeded: [
      "잃은 돈을 되찾으려는 손실 추격",
      "자신의 분석이나 감으로 결과를 통제할 수 있다는 믿음",
      "도박 사실과 채무를 숨기는 행동",
      "온라인 도박의 높은 접근성",
      "도박 충동을 유발하는 돈·시간·감정·관계 요인",
      "도박으로 인한 가족·직장·경제 문제",
    ],
    learningPoints: [
      "도박중독이 반복되는 원리",
      "뇌의 보상 기대와 불확실한 보상",
      "손실 추격과 통제 착각",
      "선택 기억과 한방 사고",
      "도박 전·중·후 감정 변화",
      "개인별 유발 요인 점검",
      "온라인 도박 접근 차단",
      "계좌·카드·현금 관리",
      "휴대폰과 연락망 정리",
      "충동이 올라올 때 행동을 미루는 방법",
      "회복 파트너와 전문기관 활용",
    ],
    tags: ["손실 추격 차단", "재정 관리", "접근 환경 차단"],
    basicProductId: "gambling-basic",
    advancedProductId: "gambling-advanced",
    certificateTitle: "도박중독 재발방지교육 수료증",
    availableDocuments: [
      "도박중독 재발방지교육 수료증",
      "도박중독 재발방지계획서",
      "도박예방 실천계획서",
      "도박중독 재발방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
    ],
    imageAlt: "돈과 휴대폰 접근 관리를 상징하는 교육 화면",
    seo: {
      title: "도박중독 재발방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "손실 추격과 도박 충동의 원리를 이해하고 돈·휴대폰·시간을 관리하는 재발 방지 온라인 교육입니다.",
    },
  },
  {
    id: "sexual-offense-prevention",
    slug: "sexual-offense-prevention",
    title: "성범죄 재범방지교육",
    shortTitle: "성범죄",
    navTitle: "성범죄 재범방지",
    summary:
      "동의와 경계, 성적 자기결정권을 이해하고, 위험한 생각과 상황을 점검하여 행동을 중단하는 예방 원칙을 학습하는 온라인 교육입니다.",
    description:
      "성범죄 사건 이후 교육 수료증과 재범방지 노력을 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "성범죄 재범방지교육",
    targetAudience:
      "성범죄 사건 이후 동의와 경계에 대한 이해를 높이고, 위험한 생각과 행동을 반복하지 않기 위한 구체적인 예방 원칙을 배우려는 사람",
    whyNeeded: [
      "침묵이나 소극적 반응을 동의로 오해하는 문제",
      "관계가 있다는 이유로 동의를 당연하게 생각하는 태도",
      "거절을 받아들이지 못하는 행동",
      "술이나 감정을 이유로 책임을 축소하는 생각",
      "디지털 공간에서 성적 침해를 가볍게 인식하는 문제",
      "피해자에게 반복적으로 연락하거나 사과를 강요하는 2차 가해 위험",
    ],
    learningPoints: [
      "성적 자기결정권의 이해",
      "자유롭고 명확한 동의",
      "동의의 철회와 경계 존중",
      "권리의식과 인지 왜곡 점검",
      "거절을 받아들이는 방법",
      "음주와 위험 상황 관리",
      "디지털 성폭력 예방",
      "성적 메시지·촬영·저장·전송의 주의사항",
      "위험한 충동이 생겼을 때 STOP 기술",
      "피해자 접촉과 2차 가해 예방",
      "재범 위험 환경 차단",
    ],
    tags: ["동의와 경계", "인지 왜곡 점검", "위험 상황 차단"],
    basicProductId: "sexual-offense-basic",
    advancedProductId: "sexual-offense-advanced",
    certificateTitle: "성범죄 재범방지교육 수료증",
    availableDocuments: [
      "성범죄 재범방지교육 수료증",
      "성범죄 재범방지계획서",
      "성범죄예방 실천계획서",
      "성범죄 재범방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
    ],
    imageAlt: "존중과 경계를 상징하는 온라인 교육 화면",
    seo: {
      title: "성범죄 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "동의와 경계, 성적 자기결정권을 이해하고 위험한 생각과 상황을 차단하는 온라인 교육입니다.",
    },
  },
  {
    id: "prostitution-prevention",
    slug: "prostitution-prevention",
    title: "성매매 재범방지교육",
    shortTitle: "성매매",
    navTitle: "성매매 재범방지",
    summary:
      "성매매 행동으로 이어지는 스트레스, 음주, 외로움, 야간 스마트폰 사용, 출장·숙박 상황과 접근경로를 점검하고 초기 단계에서 행동을 중단하는 실천 기준을 세우는 온라인 교육입니다.",
    description:
      "성매매 사건 이후 교육 수료증과 재발방지계획서, 실천계획서, 서약서를 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "성매매 재범방지교육",
    targetAudience:
      "성매매 관련 사건 이후 자기합리화와 위험상황을 점검하고, 검색·연락·이동·결제 단계의 반복을 막기 위한 구체적인 기준을 세우려는 사람",
    whyNeeded: [
      "스트레스, 음주, 외로움이 관련 검색과 연락으로 이어지는 문제",
      "이번 한 번은 괜찮다는 자기합리화 점검 필요",
      "출장·숙박, 늦은 밤 스마트폰 사용 같은 고위험 상황 관리",
      "관련 앱, 연락처, 사이트, 결제수단 등 접근경로 차단 필요",
      "충동 발생 시 즉시 멈춤과 대체행동을 실행하는 기준 필요",
    ],
    learningPoints: [
      "성매매의 법적 책임과 성적 자기결정권 이해",
      "성매매 행동으로 이어지는 감정·생각·행동 과정 점검",
      "자기합리화 사고와 위험성 축소 인식 교정",
      "검색, 광고 확인, 앱 사용, 연락, 이동, 결제 단계의 행동 차단",
      "스트레스·음주·외로움·숙박 상황별 대처계획",
      "디지털 접근환경 정리와 유해 콘텐츠 차단",
      "재발방지계획과 교육 소감문 작성",
    ],
    tags: ["접근경로 차단", "자기합리화 점검", "위험상황 관리"],
    basicProductId: "prostitution-basic",
    advancedProductId: "prostitution-advanced",
    certificateTitle: "성매매 재범방지교육 수료증",
    availableDocuments: [
      "성매매 재범방지교육 수료증",
      "성매매 재발방지계획서",
      "성매매 예방 실천계획서",
      "성매매 재범방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "성매매 재발방지 계획과 접근경로 차단을 점검하는 교육 화면",
    seo: {
      title: "성매매 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "성매매 행동의 위험상황과 접근경로를 점검하고 재발방지계획을 세우는 온라인 교육입니다.",
    },
  },

  {
    id: "drug-rehab-prevention",
    slug: "drug-addiction-relapse-prevention",
    title: "마약중독 재범방지교육",
    shortTitle: "마약중독",
    navTitle: "마약중독 재범방지",
    summary:
      "마약류 사용의 위험성을 이해하고, 재사용을 유발하는 상황과 사고방식을 점검하여 구체적인 재발방지 실천계획을 수립하는 온라인 교육과정입니다.",
    description:
      "마약중독 문제 이후 재사용 위험상황, 갈망, 유발요인, 보호요인을 점검하고 재발방지 실천계획을 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "마약중독 재범방지교육",
    targetAudience:
      "마약류 사용 문제 이후 재사용 위험을 낮추기 위해 구체적인 생활 관리 기준과 대처계획을 세우려는 사람",
    whyNeeded: [
      "재사용을 유발하는 사람·장소·감정·생활 패턴 점검 필요",
      "갈망이 올라올 때 즉시 사용할 대처 행동 필요",
      "고위험 상황을 미리 피하고 도움을 요청하는 기준 필요",
      "회복을 지지하는 관계와 일상 루틴 정리 필요",
      "재발방지 실천계획과 자기점검 기록 필요",
    ],
    learningPoints: [
      "마약류 사용의 신체적·심리적 위험 이해",
      "재사용을 유발하는 자동사고와 합리화 점검",
      "갈망과 충동이 생기는 고위험 상황 분류",
      "위험 상황 회피와 즉시 대처 행동",
      "보호요인과 지지체계 정리",
    ],
    tags: ["유발요인 점검", "재범방지 계획", "실천서약"],
    basicProductId: "drug-addiction-basic",
    advancedProductId: "drug-addiction-premium",
    certificateTitle: "마약중독 재범방지교육 수료증",
    availableDocuments: [
      "마약중독 재범방지교육 기본 수료과정 수료증",
      "교육 상세내역서",
      "마약범죄 재범방지계획서",
      "마약범죄 재범방지서약서",
      "마약범죄 재범방지실천계획서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "재사용 위험요인과 회복계획을 점검하는 온라인 교육 화면",
    seo: {
      title: "마약중독 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "마약류 사용 위험성과 재사용 유발요인을 이해하고 재발방지 실천계획을 세우는 온라인 교육입니다.",
    },
  },
  {
    id: "digital-crime",
    slug: "digital-crime-prevention",
    title: "디지털범죄 재범방지교육",
    shortTitle: "디지털범죄",
    navTitle: "디지털범죄 재범방지",
    summary:
      "온라인에서의 행동이 현실의 피해와 책임으로 이어지는 과정을 이해하고, 같은 행동을 반복하지 않기 위한 구체적인 실천계획을 수립합니다.",
    description:
      "디지털 공간에서의 행동, 감정과 충동, 온라인 사용 습관을 점검하고 피해자 보호와 재범방지 실천계획을 정리하는 온라인 교육 과정입니다.",
    heroLabel: "디지털범죄 재범방지교육",
    targetAudience:
      "디지털범죄 관련 사건 이후 자신의 온라인 행동과 사용 습관을 점검하고, 피해자 접촉과 2차 피해를 방지하며 구체적인 실천계획을 세우려는 사람",
    whyNeeded: [
      "디지털 공간의 행동이 현실의 피해로 이어지는 이유 이해",
      "피해자의 심리적·사회적 피해와 재유포 불안 이해",
      "자신의 책임 회피와 왜곡된 사고 점검",
      "분노, 질투, 수치심, 외로움 등 위험감정 파악",
      "익명 계정, 단체방, 위험 사이트 등 환경적 위험요인 파악",
      "피해자 접촉과 2차 피해 방지 원칙 이해",
      "구체적인 디지털 사용 및 재범방지계획 수립",
    ],
    learningPoints: [
      "디지털범죄의 개념과 주요 유형",
      "온라인 행동이 현실의 피해로 이어지는 과정",
      "디지털 정보의 복제성과 재유포 위험",
      "익명성과 책임 회피 사고 점검",
      "감정·생각·행동의 연결 과정",
      "왜곡된 사고와 정당화 점검",
      "위험 계정·사이트·채팅방 등 환경 관리",
      "피해자 접촉 및 2차 피해 방지",
      "충동조절과 감정조절 전략",
      "재범방지계획과 실천서약 작성",
    ],
    tags: ["온라인 행동 점검", "디지털 환경관리", "피해자 보호"],
    basicProductId: "digital-crime-basic",
    advancedProductId: "digital-crime-advanced",
    certificateTitle: "디지털범죄 재범방지교육 수료증",
    availableDocuments: [
      "디지털범죄 재범방지교육 수료증",
      "디지털범죄 재범방지교육 심화이수과정 수료증",
      "디지털범죄 재발방지계획서",
      "디지털범죄 재범방지 실천계획서",
      "디지털범죄 재범방지 실천서약서",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "스마트폰 보안과 온라인 네트워크를 점검하는 교육 화면",
    seo: {
      title: "디지털범죄 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "온라인 행동과 위험요인을 점검하고 디지털 사용환경 관리와 재범방지 실천계획을 세우는 교육입니다.",
    },
  },
  {
    id: "reckless-retaliatory-driving-prevention",
    slug: "reckless-retaliatory-driving-prevention",
    title: "난폭·보복운전 재범방지교육",
    shortTitle: "난폭·보복운전",
    navTitle: "난폭·보복운전 재범방지",
    summary:
      "도로 위 분노와 보복 심리가 위협 운전으로 이어지는 과정을 이해하고, 같은 상황에서 감속·거리두기·회피 선택을 할 수 있도록 훈련하는 온라인 교육입니다.",
    description:
      "난폭운전 또는 보복운전 사건 이후 운전 중 감정 반응, 위험한 조작 습관, 도로 위 갈등 대처 기준을 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "난폭·보복운전 재범방지교육",
    targetAudience:
      "난폭운전, 보복운전, 위협적 차선 변경, 급가속·급제동 등 운전 중 충동 행동을 점검하고 반복을 막기 위한 구체적인 운전 기준을 세우려는 사람",
    whyNeeded: [
      "끼어들기나 경적을 공격으로 받아들이는 해석 습관",
      "분노 상태에서 속도와 차간거리 조절이 무너지는 문제",
      "급가속·급제동·밀착 운전 등 위협 행동의 위험성",
      "상대 운전자를 쫓아가거나 항의하려는 보복 충동",
      "가족·직장과 공유할 안전 운전 기준 필요",
    ],
    learningPoints: [
      "난폭·보복운전의 위험성과 책임 이해",
      "도로 위 자극·해석·분노·행동의 연결 과정 점검",
      "급가속, 급제동, 진로 방해, 밀착 운전의 위험성",
      "경적·끼어들기·차선 변경 상황에서의 감정 신호 확인",
      "STOP 원칙과 감속·차간거리 확보",
      "블랙박스·신고·회피 중심의 안전 대처",
      "재범방지계획과 운전 서약 작성",
    ],
    tags: ["운전 분노", "차간거리 확보", "보복 행동 차단"],
    basicProductId: "reckless-retaliatory-driving-basic",
    advancedProductId: "reckless-retaliatory-driving-advanced",
    certificateTitle: "난폭·보복운전 재범방지교육 수료증",
    availableDocuments: [
      "난폭·보복운전 재범방지교육 수료증",
      "난폭·보복운전 재범방지계획서",
      "난폭·보복운전 예방 실천계획서",
      "난폭·보복운전 재범방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "도로 위 분노와 안전 운전 기준을 점검하는 교육 화면",
    seo: {
      title: "난폭·보복운전 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "난폭운전과 보복운전의 반복 원인을 점검하고 감속, 거리두기, 회피 중심의 안전 운전 기준을 세우는 온라인 교육입니다.",
    },
  },
  {
    id: "defamation-insult-prevention",
    slug: "defamation-insult-prevention",
    title: "악플·모욕·명예훼손 재범방지교육",
    shortTitle: "악플·모욕·명예훼손",
    navTitle: "악플·모욕·명예훼손 재범방지",
    summary:
      "악플과 감정적인 말, 게시물이 타인의 명예, 평판, 일상에 미치는 영향을 이해하고 표현 전 멈춤과 확인 기준을 세우는 온라인 교육입니다.",
    description:
      "악플, 모욕 또는 명예훼손 사건 이후 언어 습관, 온라인 게시물 작성 기준, 피해자 접촉과 2차 피해 예방 원칙을 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "악플·모욕·명예훼손 재범방지교육",
    targetAudience:
      "악플, 모욕, 명예훼손, 온라인 댓글·게시글·메신저 발언 문제 이후 표현 책임을 점검하고 반복을 막기 위한 구체적 기준을 세우려는 사람",
    whyNeeded: [
      "분노나 억울함을 즉시 글과 말로 표현하는 습관",
      "사실 확인 없이 단정적 표현을 사용하는 문제",
      "공개 게시물과 단체 대화방의 파급력을 가볍게 보는 태도",
      "사과나 해명을 이유로 피해자에게 반복 접촉하는 위험",
      "온라인 사용시간과 게시 전 확인 기준 필요",
    ],
    learningPoints: [
      "악플·모욕·명예훼손의 책임 구조와 피해 영향 이해",
      "감정, 자동사고, 표현 행동의 연결 과정 점검",
      "사실 주장과 의견 표현의 위험 차이",
      "온라인 게시물·댓글·메신저 작성 전 확인 기준",
      "피해자 접촉과 2차 피해 방지 원칙",
      "삭제·정정·사과 과정에서 지켜야 할 절차",
      "재범방지계획과 표현 서약 작성",
    ],
    tags: ["표현 책임", "게시 전 확인", "2차 피해 예방"],
    basicProductId: "defamation-insult-basic",
    advancedProductId: "defamation-insult-advanced",
    certificateTitle: "악플·모욕·명예훼손 재범방지교육 수료증",
    availableDocuments: [
      "악플·모욕·명예훼손 재범방지교육 수료증",
      "악플·모욕·명예훼손 재범방지계획서",
      "악플·모욕·명예훼손 예방 실천계획서",
      "악플·모욕·명예훼손 재범방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "온라인 게시물과 표현 책임을 점검하는 교육 화면",
    seo: {
      title:
        "악플·모욕·명예훼손 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "악플, 모욕과 명예훼손의 책임과 피해 영향을 이해하고 말과 글의 재범방지 기준을 세우는 온라인 교육입니다.",
    },
  },
  {
    id: "unlicensed-driving-prevention",
    slug: "unlicensed-driving-prevention",
    title: "무면허운전 재범방지교육",
    shortTitle: "무면허운전",
    navTitle: "무면허운전 재범방지",
    summary:
      "면허 정지·취소 또는 미취득 상태에서 운전하게 된 상황과 판단 과정을 점검하고, 운전을 차단하기 위한 생활 기준을 세우는 온라인 교육입니다.",
    description:
      "무면허운전 사건 이후 운전 습관과 이동 계획을 다시 정리하고 재범방지 노력을 문서화할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "무면허운전 재범방지교육",
    targetAudience:
      "무면허운전 사건 이후 면허 상태 확인, 차량 접근 차단, 이동 대안 마련 등 반복 방지 기준을 세우려는 사람",
    whyNeeded: [
      "면허 상태 확인 없이 운전하는 습관",
      "짧은 거리나 익숙한 길이라는 자기합리화",
      "차량 열쇠와 차량 접근 관리 부족",
      "대체 이동수단을 미리 정하지 않는 문제",
      "동승자와 가족에게 공유할 운전 금지 기준 필요",
    ],
    learningPoints: [
      "무면허운전의 위험성과 책임 이해",
      "면허 정지·취소 기간 확인 기준",
      "운전 충동이 생기는 상황 점검",
      "차량 접근 차단과 열쇠 관리",
      "택시·대중교통·동행 요청 계획",
      "고위험 시간대 이동 계획",
      "재범방지 서약과 점검표 작성",
    ],
    tags: ["면허 상태 확인", "운전 차단", "이동 대안"],
    basicProductId: "unlicensed-driving-basic",
    advancedProductId: "unlicensed-driving-advanced",
    certificateTitle: "무면허운전 재범방지교육 수료증",
    availableDocuments: [
      "무면허운전 재범방지교육 수료증",
      "무면허운전 재범방지계획서",
      "무면허운전 예방 실천계획서",
      "무면허운전 재범방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "운전면허와 차량 이용 기준을 점검하는 교육 화면",
    seo: {
      title: "무면허운전 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "무면허운전의 반복 원인을 점검하고 차량 접근 차단과 이동 대안을 세우는 온라인 교육입니다.",
    },
  },
  {
    id: "hangover-driving-prevention",
    slug: "hangover-driving-prevention",
    title: "숙취운전 재발방지교육",
    shortTitle: "숙취운전",
    navTitle: "숙취운전 재발방지",
    summary:
      "전날 음주가 다음 날 판단력과 운전 능력에 미치는 영향을 이해하고, 숙취 상태 운전을 막기 위한 생활 규칙을 세우는 온라인 교육입니다.",
    description:
      "숙취운전 사건 이후 음주 일정, 귀가 방법, 다음 날 차량 이용 기준을 정리하고 재발방지 노력을 문서화할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "숙취운전 재발방지교육",
    targetAudience:
      "전날 음주 후 다음 날 운전 위험을 경험했거나, 숙취운전을 반복하지 않기 위한 구체적인 기준을 세우려는 사람",
    whyNeeded: [
      "술이 깼다고 느껴도 반응속도와 판단력이 회복되지 않는 문제",
      "다음 날 일정 때문에 운전을 강행하는 상황",
      "음주량과 귀가 시간을 기록하지 않는 습관",
      "차량을 두고 귀가하는 대안 부족",
      "숙취 상태 운전 금지 기준을 가족·직장과 공유할 필요",
    ],
    learningPoints: [
      "숙취가 운전능력에 미치는 영향",
      "전날 음주량과 다음 날 운전 위험 점검",
      "음주 일정 전 차량 미사용 기준",
      "다음 날 운전 금지 시간 정하기",
      "대중교통·택시·동행 요청 계획",
      "가족과 차량 열쇠 관리",
      "숙취운전 재발방지계획 작성",
    ],
    tags: ["숙취 위험", "다음 날 운전 차단", "생활 기준"],
    basicProductId: "hangover-driving-basic",
    advancedProductId: "hangover-driving-advanced",
    certificateTitle: "숙취운전 재발방지교육 수료증",
    availableDocuments: [
      "숙취운전 재발방지교육 수료증",
      "숙취운전 재발방지계획서",
      "숙취운전 예방 실천계획서",
      "숙취운전 재발방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "다음 날 운전 위험과 이동 계획을 점검하는 교육 화면",
    seo: {
      title: "숙취운전 재발방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "전날 음주와 다음 날 운전 위험을 이해하고 숙취운전 재발방지 기준을 세우는 온라인 교육입니다.",
    },
  },
  {
    id: "voice-phishing-prevention",
    slug: "voice-phishing-prevention",
    title: "보이스피싱 재범방지교육",
    shortTitle: "보이스피싱",
    navTitle: "보이스피싱 재범방지",
    summary:
      "보이스피싱 범죄의 구조와 가담 위험요인을 이해하고, 범죄 제안과 고위험 상황을 차단하기 위한 실천 기준을 수립하는 온라인 교육입니다.",
    description:
      "보이스피싱 사건 이후 교육 수료증과 재범방지계획, 실천계획, 서약서를 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "보이스피싱 재범방지교육",
    targetAudience:
      "보이스피싱 사건 이후 범죄 가담 경위와 위험요인을 점검하고, 유사한 범죄 제안에 다시 노출되지 않기 위한 구체적인 기준을 세우려는 사람",
    whyNeeded: [
      "고수익 아르바이트, 현금 전달, 계좌 제공 등 범죄 제안의 위험성 이해",
      "범죄 가담으로 이어지는 상황적 압박과 자기합리화 점검",
      "피해자의 경제적·심리적 피해 영향 이해",
      "의심스러운 연락과 제안을 거절하고 신고하는 기준 필요",
      "재범 예방을 위한 연락망·금전거래·구직경로 관리 필요",
    ],
    learningPoints: [
      "보이스피싱 범죄 구조와 주요 가담 유형",
      "현금수거책·전달책·계좌대여의 법적 책임",
      "피해자에게 미치는 경제적·심리적 영향",
      "고수익 제안과 지인 권유 상황의 위험 신호",
      "범죄 제안 거절과 신고 절차",
      "연락처, 메신저, 구직 채널 관리",
      "재범방지계획과 실천서약 작성",
    ],
    tags: ["범죄 제안 차단", "금전거래 점검", "재범 방지 계획"],
    basicProductId: "voice-phishing-basic",
    advancedProductId: "voice-phishing-advanced",
    certificateTitle: "보이스피싱 재범방지교육 수료증",
    availableDocuments: [
      "보이스피싱 재범방지교육 수료증",
      "보이스피싱 재범방지계획서",
      "보이스피싱 예방 실천계획서",
      "보이스피싱 재범방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "보이스피싱 범죄 제안과 금전거래 위험을 점검하는 교육 화면",
    seo: {
      title: "보이스피싱 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "보이스피싱 범죄 구조와 가담 위험요인을 점검하고 유사 범죄 제안을 차단하는 온라인 재범방지교육입니다.",
    },
  },
  {
    id: "digital-sexual-crime-prevention",
    slug: "digital-sexual-crime-prevention",
    title: "디지털성범죄 재범방지교육",
    shortTitle: "디지털성범죄",
    navTitle: "디지털성범죄 재범방지",
    summary:
      "디지털성범죄의 피해 영향과 온라인 환경의 위험요인을 이해하고, 동의 없는 촬영·저장·유포 등 행동을 반복하지 않기 위한 실천 기준을 수립하는 온라인 교육입니다.",
    description:
      "디지털성범죄 사건 이후 교육 수료증과 재범방지계획, 실천계획, 서약서를 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "디지털성범죄 재범방지교육",
    targetAudience:
      "디지털성범죄 사건 이후 온라인 행동과 왜곡된 인식을 점검하고, 피해자 보호와 재범 예방을 위한 구체적인 기준을 세우려는 사람",
    whyNeeded: [
      "동의 없는 촬영·저장·전송·유포의 피해 영향 이해",
      "온라인 익명성과 자료 복제성을 가볍게 보는 인식 점검",
      "성적 자기결정권과 디지털 경계 존중 필요",
      "피해자 접촉과 2차 피해 방지 원칙 이해",
      "재범 위험이 있는 기기·계정·채팅방 관리 필요",
    ],
    learningPoints: [
      "디지털성범죄의 개념과 주요 유형",
      "동의와 디지털 경계의 의미",
      "피해자의 심리적·사회적 피해와 재유포 불안",
      "왜곡된 인식과 책임 회피 사고 점검",
      "위험 계정·채팅방·사이트 관리",
      "피해자 접촉 및 2차 피해 방지",
      "재범방지계획과 실천서약 작성",
    ],
    tags: ["동의와 경계", "온라인 환경관리", "피해자 보호"],
    basicProductId: "digital-sexual-crime-basic",
    advancedProductId: "digital-sexual-crime-advanced",
    certificateTitle: "디지털성범죄 재범방지교육 수료증",
    availableDocuments: [
      "디지털성범죄 재범방지교육 수료증",
      "디지털성범죄 재범방지계획서",
      "디지털성범죄 예방 실천계획서",
      "디지털성범죄 재범방지 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육: 심화이수과정·심리상담 종합과정 제공",
      "준법의식 교육 수료증: 심화이수과정·심리상담 종합과정 제공",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "디지털성범죄 피해 예방과 온라인 경계를 점검하는 교육 화면",
    seo: {
      title: "디지털성범죄 재범방지교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "디지털성범죄의 피해 영향과 온라인 위험요인을 점검하고 책임 있는 디지털 행동 기준을 세우는 온라인 교육입니다.",
    },
  },
  {
    id: "legal-compliance-awareness",
    slug: "legal-compliance-awareness",
    title: "준법의식 교육",
    shortTitle: "준법의식",
    navTitle: "준법의식 교육",
    summary:
      "사건 이후 법규 준수 태도와 의사결정 기준을 점검하고, 같은 문제가 반복되지 않도록 생활 속 준법 실천계획을 세우는 온라인 교육입니다.",
    description:
      "준법의식 교육 수료증과 개선계획서, 실천계획서, 서약서를 정리할 수 있도록 구성한 온라인 교육 과정입니다.",
    heroLabel: "준법의식 교육",
    targetAudience:
      "사건 이후 자신의 판단 기준과 생활 습관을 점검하고, 법규 준수와 재발방지 노력을 구체적으로 정리하려는 사람",
    whyNeeded: [
      "순간적 판단과 자기합리화가 법규 위반으로 이어지는 문제",
      "규칙을 가볍게 여기거나 예외를 만드는 습관",
      "감정, 관계, 업무 압박 상황에서 준법 기준이 흔들리는 위험",
      "피해와 사회적 신뢰 손상을 이해하고 책임을 정리할 필요",
      "생활 속 준법 실천 기준과 점검 루틴 필요",
    ],
    learningPoints: [
      "준법의식과 책임 인식의 의미",
      "법규 위반으로 이어지는 상황과 사고방식 점검",
      "피해 영향과 사회적 신뢰 손상 이해",
      "자기합리화와 예외 만들기 사고 확인",
      "위험 상황에서 멈춤과 확인 절차 세우기",
      "가족·직장·조력자와 공유할 준법 기준",
      "준법 실천계획과 서약 작성",
    ],
    tags: ["준법 기준", "책임 인식", "생활 실천계획"],
    basicProductId: "legal-compliance-awareness-basic",
    advancedProductId: "legal-compliance-awareness-advanced",
    certificateTitle: "준법의식 교육 수료증",
    availableDocuments: [
      "준법의식 교육 수료증",
      "준법의식 개선계획서",
      "준법생활 실천계획서",
      "준법의식 실천 서약서",
      "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함",
      "교육 소감문 작성자료: 심화이수과정·심리상담 종합과정 제공",
      "반성문 자기점검 및 작성 참고자료: 심화이수과정·심리상담 종합과정 제공",
      "재범방지 교육 이수 상세 내역서: 심화이수과정·심리상담 종합과정 제공",
    ],
    imageAlt: "법규 준수와 생활 실천계획을 점검하는 교육 화면",
    seo: {
      title: "준법의식 교육 온라인 과정 | 리셋 재범방지교육센터",
      description:
        "사건 이후 준법 태도와 의사결정 기준을 점검하고 생활 속 준법 실천계획을 세우는 온라인 교육입니다.",
    },
  },
];

const addedPlatformCourses = [
  ["obstruction-public-duty-prevention", "obstruction-public-duty-prevention", "공무집행방해 재범방지교육", "공무집행방해"],
  ["gambling-venue-prevention", "gambling-venue-prevention", "도박장개설죄 재범방지교육", "도박장개설죄"],
  ["corporate-crime-prevention", "corporate-crime-prevention", "횡령,배임,담합 등 기업범죄 재범방지교육", "기업범죄"],
  ["property-crime-prevention", "property-crime-prevention", "재산범죄 재범방지교육", "재산범죄"],
  ["school-violence-prevention", "school-violence-prevention", "학교폭력 재발방지교육", "학교폭력"],
  ["domestic-violence-prevention", "domestic-violence-prevention", "가정폭력 재발방지교육", "가정폭력"],
] as const;

for (const [id, slug, title, shortTitle] of addedPlatformCourses) {
  const prefix = id.replace(/-prevention$/, "");
  platformCourseCategories.push({
    id, slug, title, shortTitle, navTitle: title.replace(/교육$/, ""), heroLabel: title,
    summary: `${shortTitle}의 위험요인과 반복 과정을 이해하고 재발방지 실천계획을 세우는 온라인 교육입니다.`,
    description: `${shortTitle} 관련 행동의 피해와 법적 책임을 이해하고 인지왜곡, 위험상황, 대안 행동을 점검합니다.`,
    targetAudience: `${shortTitle} 사건 이후 재발방지교육과 구체적인 실천계획이 필요한 분`,
    whyNeeded: ["행동의 위험성과 피해 영향 이해", "반복 위험요인과 인지왜곡 점검", "STOP 기법과 재발방지 실천계획 수립"],
    learningPoints: ["개념과 주요 유형", "법적 책임", "피해 영향", "반복 위험요인", "인지왜곡 점검", "STOP 기법", "대안 행동", "30일 실천계획"],
    tags: ["책임 인식", "위험요인 점검", "재발 방지 계획"],
    basicProductId: prefix + "-basic", advancedProductId: prefix + "-advanced",
    certificateTitle: title + " 수료증",
    availableDocuments: [title + " 수료증", shortTitle + " 재발방지계획서", shortTitle + " 예방 실천계획서", shortTitle + " 재발방지 서약서", "인지행동기반 재발방지교육 이수증: 심화이수과정에 한함", "교육이수 상세내역서: 심화이수과정·심리상담 종합과정 제공"],
    imageAlt: `${shortTitle} 재발방지 실천계획을 점검하는 온라인 교육 화면`,
    seo: { title: `${title} 온라인 과정 | 리셋 재범방지교육센터`, description: `${shortTitle}의 위험요인을 점검하고 재발방지계획을 세우는 온라인 교육입니다.` },
  });
}

export const commonFaqs = [
  ...DAILY_REFLECTION_FAQS,
  [
    "교육 수료 후 어떤 자료를 받을 수 있나요?",
    "과정에 따라 교육 수료증, 재범방지계획서, 실천계획서, 서약서 등의 자료를 발급받을 수 있습니다. 심화이수과정과 심리상담 종합과정에서는 인지행동기반 재범방지교육 및 이수증, 준법의식교육 및 수료증, 반성문 자기점검 및 작성 참고자료, 교육소감문, 교육이수 상세내역서가 추가로 제공됩니다.",
  ],
  [
    "발급받은 자료를 경찰·검찰·법원 등에 제출할 수 있나요?",
    "교육 수료증, 재발방지계획서, 실천계획서 등은 교육 참여 사실과 재범방지 노력을 정리한 양형자료로 수사기관·법원 등에 제출할 수 있습니다. 다만 개별 사건에서의 제출 필요성, 활용 가능 여부 및 평가 결과는 사건의 내용과 제출기관의 판단에 따라 달라질 수 있습니다.",
  ],
  [
    "기본 수료과정과 심화이수과정 중 어떤 과정을 선택해야 하나요?",
    "교육 이수와 기본적인 수료자료가 필요한 경우에는 기본 수료과정을 선택할 수 있습니다. 교육이수 내용과 재범방지를 위한 노력을 보다 구체적으로 정리하고 싶다면 심화이수과정을 권장합니다. 심화이수과정과 심리상담 종합과정에는 기본 수료과정의 구성과 함께 인지행동기반 재범방지교육 및 이수증, 준법의식교육 및 수료증, 반성문 자기점검 및 작성 참고자료, 교육이수 상세내역서가 추가로 제공됩니다.",
  ],
  [
    "교육은 온라인으로 바로 수강할 수 있나요?",
    "결제 완료 후 온라인으로 교육을 수강할 수 있으며, 과정별 교육을 정상적으로 이수한 후 해당 과정의 수료자료를 발급받을 수 있습니다.",
  ],
] as const;

export const changeLearningAreas = [
  [
    "행동의 원인 이해",
    "문제 행동이 어떤 감정, 생각, 상황에서 시작되는지 점검합니다.",
  ],
  [
    "위험 신호 확인",
    "행동이 반복되기 전에 나타나는 신체·감정·환경적 신호를 알아차립니다.",
  ],
  [
    "대처 행동 학습",
    "위험한 순간에 멈추고, 거리를 두고, 도움을 요청하는 행동을 학습합니다.",
  ],
  [
    "생활 구조 변경",
    "음주, 돈, 휴대폰, 관계, 시간 등 재발 위험을 높이는 환경을 조정합니다.",
  ],
] as const;

export const processSteps = [
  ["교육 선택", "사건 유형과 필요한 교육 범위에 맞는 과정을 확인합니다."],
  [
    "과정 결제",
    "기본 수료과정 또는 심화이수과정을 선택하고 온라인으로 결제합니다.",
  ],
  ["온라인 수강", "결제 후 내 강의실에서 PC 또는 모바일로 교육을 수강합니다."],
  [
    "수료증 및 양형자료 확인",
    "수강 후 과정에서 제공되는 수료증과 양형자료를 확인하고 인쇄하거나 PDF로 저장합니다.",
  ],
] as const;

// The added courses above share one template for whyNeeded/learningPoints.
// Public pages show that data only for courses with their own content, so the
// same list is not repeated under different crime names.
const templatedLearningCourseIds = new Set<string>(addedPlatformCourses.map(([id]) => id));

export function hasCourseSpecificLearning(course: Pick<CourseCategory, "id">) {
  return !templatedLearningCourseIds.has(course.id);
}

export function getPlatformCourseBySlug(slug: string) {
  return (
    platformCourseCategories.find((course) => course.slug === slug) || null
  );
}

export function getPlatformCourseProducts(
  course: CourseCategory,
): ApplicationProduct[] {
  const category = getApplicationCategory(course.id);
  if (category?.products.length) {
    return category.products;
  }

  if (course.id === "dui") {
    return [duiDocumentsApplicationProduct, duiCbtAdvancedApplicationProduct];
  }

  return [];
}

export function getMainProductPair(course: CourseCategory) {
  const products = getPlatformCourseProducts(course);
  return {
    basic:
      products.find((product) => product.id === course.basicProductId) ||
      products[0] ||
      null,
    advanced:
      products.find((product) => product.id === course.advancedProductId) ||
      products[products.length - 1] ||
      null,
  };
}

export function getApplyHref(course: CourseCategory, productId?: string) {
  const query = new URLSearchParams({ categoryId: course.id });
  if (productId) query.set("productId", productId);
  return "/checkout/order?" + query.toString();
}
