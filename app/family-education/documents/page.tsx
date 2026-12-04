"use client";

import { useEffect, useMemo, useState } from "react";
import {
  familyCourses,
  type FamilyCourseKey,
} from "@/lib/course/family-education";
import { familyPracticeExamples } from "@/lib/course/family-practice-examples";
import { approvedFamilyPetitionExamples } from "@/lib/course/family-petition-examples";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import {
  getVerifiedUserEnrollments,
  isEnrollmentActive,
} from "@/lib/course/enrollment-service";

const notice = `본 자료는 가족이 탄원서를 직접 작성할 때 참고할 수 있도록 제공되는 교육용 작성 참고자료입니다.\n\n아래 예시는 실제 사건이나 실제 인물을 대상으로 작성된 것이 아닌 가상의 사례입니다.\n\n예시 문장을 그대로 복사하기보다 실제 경험한 사실과 교육대상자의 변화, 가족이 확인한 재범방지 노력 등을 바탕으로 작성해주세요.\n\n실제로 존재하지 않는 합의, 피해회복, 치료, 상담, 금주, 취업, 봉사활동 또는 기타 사실을 작성해서는 안 됩니다.`;

const planExamples: Record<
  FamilyCourseKey,
  { risks: string[]; actions: string[] }
> = {
  dui: {
    risks: [
      "회식 또는 모임에서 음주",
      "차량을 가져간 상태에서 음주",
      "전날 늦은 시간까지 음주",
      "숙취가 의심되는 아침",
      "대리운전 이용이 어려운 상황",
    ],
    actions: [
      "음주가 예정된 날에는 차량을 가져가지 않는다.",
      "차량을 가져간 상태에서 술을 마신 경우 대리운전 또는 택시를 이용한다.",
      "대리운전 이용이 어려우면 차량을 두고 귀가하고 다음 날 회수한다.",
      "전날 음주량이 많았거나 숙취가 의심되면 다음 날에도 운전하지 않는다.",
      "가족은 필요한 경우 귀가방법과 차량 이용 여부를 함께 확인한다.",
    ],
  },
  "sexual-offense": {
    risks: [
      "타인의 의사와 경계를 가볍게 판단하는 상황",
      "위험상황 또는 문제행동의 징후",
      "충동적 행동이 높아지는 상황",
      "온라인·오프라인 생활환경의 위험요인",
      "재범 위험이 높아졌지만 도움을 요청하지 않는 상황",
    ],
    actions: [
      "타인의 의사와 경계를 존중한다.",
      "문제행동 징후를 숨기거나 축소하지 않는다.",
      "위험한 온라인·오프라인 환경을 점검한다.",
      "위험이 높아지면 가족 또는 적절한 도움을 요청한다.",
      "지속적인 교육과 자기관리를 지원한다.",
    ],
  },
  "digital-sexual-crime": {
    risks: [
      "동의 없는 촬영·저장·전송·공유 위험",
      "온라인 위험환경 노출",
      "충동적인 디지털 기기 사용",
      "타인의 사생활과 권리를 가볍게 보는 상황",
    ],
    actions: [
      "동의와 사생활 존중 원칙을 확인한다.",
      "위험한 온라인 환경을 피한다.",
      "문제행동 징후를 숨기지 않는다.",
      "필요하면 가족 또는 적절한 도움을 요청한다.",
    ],
  },
  violence: {
    risks: [
      "언쟁이 격해질 때",
      "분노가 높아질 때",
      "음주 후 갈등",
      "모욕감을 느낀 상황",
      "상대방과 직접 충돌할 가능성이 높은 상황",
    ],
    actions: [
      "대화를 일시중단한다.",
      "현장에서 벗어나 감정을 가라앉힐 시간을 확보한다.",
      "가족에게 연락한다.",
      "폭력적 언행을 하지 않고 진정 후 대화한다.",
      "반복적으로 어려움이 발생하면 적절한 도움을 요청한다.",
    ],
  },
  "property-crime": {
    risks: [
      "경제적 어려움",
      "과도한 채무",
      "충동적 소비",
      "빠르게 돈을 벌 수 있다는 제안",
      "불법적이거나 불명확한 경제활동",
      "금전문제를 혼자 해결하려는 상황",
    ],
    actions: [
      "월별 수입·지출을 확인한다.",
      "중요한 금전결정과 새로운 채무 발생 전 가족과 상의한다.",
      "불법 또는 불명확한 경제활동을 거절한다.",
      "경제적 위기에는 합법적인 해결방법을 우선한다.",
      "필요한 경우 관련 전문기관의 도움을 활용한다.",
    ],
  },
  "alcohol-drug": {
    risks: [
      "스트레스 증가",
      "음주·사용을 권하는 사람과의 만남",
      "과거 사용환경 노출",
      "가족갈등",
      "감정적으로 힘든 상황",
      "다시 사용하고 싶은 욕구가 높아지는 상황",
    ],
    actions: [
      "위험환경에서 벗어난다.",
      "재발징후를 숨기지 않고 가족에게 알린다.",
      "건강한 대체활동을 활용한다.",
      "가족과 대화한다.",
      "필요한 경우 전문기관에 도움을 요청한다.",
    ],
  },
};

const petitionPoints: Record<FamilyCourseKey, string[]> = {
  dui: [
    "나는 누구이며 교육대상자와 어떤 관계인가?",
    "사건 이후 교육대상자의 모습을 실제로 어떻게 보았는가?",
    "교육대상자가 현재 실제로 하고 있는 노력은 무엇인가?",
    "가족교육을 통해 무엇을 알게 되었는가?",
    "음주·차량 이용·숙취운전 등을 가족이 어떻게 관리할 것인가?",
    "앞으로 가족이 어떤 방식으로 재범방지를 지원할 것인가?",
  ],
  "sexual-offense": [
    "가족도 사건을 가볍게 여기지 않는다는 점",
    "피해자 관점과 타인의 경계를 존중해야 한다는 인식",
    "교육대상자가 자신의 행동과 사고방식을 점검하는 모습",
    "가족이 배운 적절한 경계와 지원방법",
    "위험한 상황이나 행동을 무조건 감싸지 않겠다는 태도",
    "생활환경 관리와 지속적인 교육·자기관리 지원",
  ],
  "digital-sexual-crime": [
    "디지털 환경에서도 피해와 권리를 가볍게 보지 않는 태도",
    "동의·사생활·경계를 존중하는 인식",
    "촬영·저장·전송·공유 행동의 책임 점검",
    "온라인 위험환경 회피와 가족의 지원방법",
    "문제행동을 온라인이라는 이유로 축소하지 않는 태도",
  ],
  violence: [
    "폭력행위를 정당화하지 않는 태도",
    "분노·갈등 상황에서의 잘못된 대응 인식",
    "교육대상자의 감정조절 노력",
    "갈등 발생 시 상황에서 벗어나기와 언쟁 중단",
    "감정이 진정된 뒤 대화하는 원칙",
    "가족의 적절한 개입과 비폭력적 문제해결 지원",
  ],
  "property-crime": [
    "타인의 재산권 침해에 대한 책임 인식",
    "경제적 어려움을 범죄의 정당화 사유로 사용하지 않음",
    "잘못된 판단과 행동에 대한 점검",
    "소비·채무·금전관리",
    "위험한 경제상황에서 가족과 상의",
    "책임 있는 의사결정과 재범방지교육 참여",
  ],
  "alcohol-drug": [
    "알코올·약물 문제를 단순 의지문제로만 보지 않음",
    "위험상황 및 유발요인 이해",
    "사용을 부추기는 환경 피하기",
    "가족의 건강한 의사소통",
    "필요한 경우 전문기관 이용 지원",
    "지나친 통제보다 적절한 회복·재발방지 지원",
  ],
};

const petitionExamples: Record<
  Exclude<FamilyCourseKey, "digital-sexual-crime">,
  string
> = {
  dui: `존경하는 재판장님께.\n\n저는 이번 사건의 교육대상자 김민수의 어머니 김영희입니다.\n\n가족으로서 이번 사건을 접한 뒤 큰 걱정과 함께 아들이 자신의 잘못을 얼마나 무겁게 받아들이고 있는지 가까이에서 지켜보게 되었습니다. 음주 후에는 절대로 운전해서는 안 된다는 기본적인 원칙을 지키지 못한 것은 어떠한 이유로도 가볍게 볼 수 없는 잘못이라고 생각합니다.\n\n사건 이후 아들은 자신의 음주습관과 음주 후 잘못된 판단이 어떻게 위험한 행동으로 이어질 수 있는지 돌아보려고 노력하고 있습니다. 재범방지교육에 참여하고, 음주가 예정된 날에는 차량을 이용하지 않는 등 구체적인 생활원칙을 세우는 모습을 가족도 확인하고 있습니다.\n\n저 역시 가족교육에 참여하면서 단순히 “다시는 하지 마라”고 말하는 것만으로는 재범을 예방하기 어렵다는 점을 알게 되었습니다. 앞으로 가족도 음주상황과 차량 이용 여부를 함께 확인하고, 음주한 경우에는 대중교통이나 택시 등을 이용하도록 하며, 숙취가 남아 있을 가능성이 있는 경우에도 운전하지 않도록 함께 점검하겠습니다.\n\n이번 일을 단순히 지나간 실수로 생각하지 않고 가족도 지속적으로 관심을 가지고 재범방지를 위한 생활습관이 유지될 수 있도록 돕겠습니다.\n\n아들이 자신의 잘못을 진지하게 돌아보고 다시는 같은 행동을 반복하지 않도록 노력하는 과정을 가족도 책임감을 가지고 함께하겠습니다. 이러한 변화와 노력을 살펴봐 주시기를 조심스럽게 부탁드립니다.`,
  "sexual-offense": `존경하는 재판장님께.\n\n저는 교육대상자 김민수의 어머니 김영희입니다. 가족도 이번 사건을 결코 가볍게 여기지 않으며, 가족이라는 이유로 잘못된 행동을 감싸거나 사건의 의미를 축소하지 않겠습니다.\n\n사건 이후 아들은 자신의 잘못된 행동과 사고방식을 점검하고 성범죄 재범방지교육에 참여하고 있습니다. 교육을 통해 타인의 의사와 경계를 존중하는 것이 얼마나 중요한지 가족도 함께 이해하게 되었습니다.\n\n저도 가족교육을 통해 적절한 경계와 책임 있는 지원방법을 배웠습니다. 위험한 상황이나 행동이 보일 때 무조건 감싸지 않고 문제행동의 징후를 가볍게 넘기지 않겠습니다. 생활환경과 위험상황을 함께 점검하고 필요한 교육과 자기관리를 지속할 수 있도록 지원하겠습니다.\n\n가족은 실제로 확인한 변화만을 바탕으로 책임 있게 돕겠습니다. 같은 행동을 반복하지 않도록 노력하는 과정을 살펴봐 주시기를 조심스럽게 부탁드립니다.`,
  violence: `존경하는 재판장님께.\n\n저는 교육대상자 김민수의 어머니 김영희입니다. 가족도 어떠한 이유로든 폭력적인 행동이 정당화될 수 없다는 점을 분명하게 인식하고 있습니다.\n\n사건 이후 아들은 분노와 갈등 상황에서 자신의 잘못된 대응을 돌아보고 폭력범죄 재범방지교육에 참여하며 감정조절 방법을 배우고 있습니다.\n\n저도 가족교육에 참여하여 앞으로 갈등이나 분노가 높아지는 상황에서는 즉시 상황에서 벗어나 감정을 가라앉힌 후 문제를 해결하도록 가족도 함께 돕겠습니다. 언쟁을 중단하고 진정된 뒤 대화하는 원칙을 지키도록 지원하겠습니다.\n\n가족이라는 이유로 폭력적인 행동을 감싸기보다 같은 일이 반복되지 않도록 필요한 부분은 분명하게 이야기하고 재범방지 노력을 지속할 수 있도록 지원하겠습니다.`,
  "property-crime": `존경하는 재판장님께.\n\n저는 교육대상자 김민수의 어머니 김영희입니다. 경제적으로 어려운 상황이 있었다고 하더라도 타인의 재산을 침해하는 행동이 정당화될 수 없다는 점을 가족도 분명하게 인식하고 있습니다.\n\n사건 이후 아들은 자신의 잘못된 판단과 행동을 돌아보고 재산범죄 재범방지교육에 참여하고 있습니다. 가족도 건전한 경제생활과 책임 있는 의사결정의 중요성을 배우게 되었습니다.\n\n앞으로 중요한 금전문제나 경제적 어려움이 발생할 경우 혼자 잘못된 판단을 하지 않도록 가족과 먼저 상의하고, 수입과 지출을 계획적으로 관리할 수 있도록 함께 점검하겠습니다. 불법적이거나 불명확한 경제활동을 거절하고 합법적인 해결방법을 우선하도록 지원하겠습니다.\n\n가족도 잘못을 축소하지 않고 실제로 확인되는 변화와 재범방지 실천을 책임 있게 돕겠습니다.`,
  "alcohol-drug": `존경하는 재판장님께.\n\n저는 교육대상자 김민수의 어머니 김영희입니다. 가족은 사건과 관련된 잘못을 변명하지 않으며, 알코올·약물 문제를 단순한 의지의 문제로만 보지 않고 위험상황과 유발요인을 구체적으로 이해하려고 노력하고 있습니다.\n\n사건 이후 아들은 자신의 생활환경과 재발 위험요인을 점검하고 관련 재범방지교육에 참여하고 있습니다. 저도 가족교육을 통해 사용을 부추기는 환경을 피하고 건강하게 의사소통하는 방법을 배웠습니다.\n\n앞으로 위험신호가 나타나면 숨기거나 비난하기보다 조기에 알리고 위험환경에서 벗어나도록 돕겠습니다. 필요한 경우 전문기관의 도움을 이용할 수 있도록 지원하되, 지나친 통제보다는 책임 있는 경계와 지원을 이어가겠습니다. 실제로 받지 않은 치료나 상담을 받고 있다고 작성하지 않겠습니다.\n\n가족도 회복과 재발방지 노력이 지속될 수 있도록 책임감을 가지고 함께하겠습니다.`,
};

// 과정별 교육내용과 가족의 실제 지원계획이 드러나는 완성형 교육 예시입니다.
const petitionExamplesV2: Record<FamilyCourseKey, string> = {
  dui: `존경하는 재판장님께.\n\n저는 이번 사건의 교육대상자 김민수의 어머니 김영희입니다.\n\n이번 사건을 겪으며 가족으로서 큰 충격과 걱정을 느꼈습니다. 음주운전은 본인뿐 아니라 다른 사람의 생명과 안전까지 위협할 수 있는 행동이므로 가족이라는 이유로 아들의 잘못을 가볍게 여기거나 감싸서는 안 된다고 생각합니다.\n\n사건 이후 아들이 자신의 행동을 돌아보고 재범방지교육에 참여하는 과정을 지켜보았습니다. 저도 음주운전 재범방지 가족교육에 참여하여 음주가 예상되는 상황과 차량 이용을 사전에 분리하고, 숙취 가능성까지 고려해 운전을 피하는 구체적인 생활원칙이 중요하다는 점을 배웠습니다.\n\n앞으로 음주가 예정된 날에는 차량을 가져가지 않도록 확인하고, 차량을 가져간 상태에서 술을 마시면 대리운전·택시·대중교통을 이용하도록 하겠습니다. 전날 늦게까지 음주했거나 숙취가 의심되는 날에는 운전하지 않도록 함께 점검하겠습니다. 위험한 음주습관이 나타나면 추가 교육이나 상담 등 필요한 도움도 권유하겠습니다.\n\n다시 운전하지 않을 책임은 아들 본인에게 있으며, 가족은 그 책임을 대신하지 않고 책임 있는 변화를 지속하도록 지원하겠습니다. 위험한 판단이 보이면 가족이라는 이유로 묵인하지 않고 분명히 제지하겠습니다. 가족교육에서 배운 내용을 일상에서 꾸준히 실천하겠습니다.\n\n아들이 자신의 잘못을 진지하게 받아들이고 재범방지 노력을 이어가며 가족도 구체적인 지원에 참여하고 있다는 점을 살펴봐 주시기를 조심스럽게 부탁드립니다.`,
  "sexual-offense": `존경하는 재판장님께.\n\n저는 이번 사건의 교육대상자 김민수의 어머니 김영희입니다. 이번 사건을 알게 된 뒤 가족으로서 큰 충격과 무거운 책임감을 느꼈습니다. 가족이라는 이유로 행동을 감싸거나 사건의 의미를 축소해서는 안 되며, 상대방의 의사와 경계를 존중하지 않는 행동은 가볍게 생각할 수 없다는 점을 분명히 인식하고 있습니다.\n\n저도 성범죄 재범방지 가족교육에 참여하여 재범방지는 단순한 다짐이 아니라 잘못된 생각과 행동을 점검하고 위험상황을 미리 인식하며 타인의 의사와 경계를 존중하는 생활을 지속하는 과정임을 배웠습니다. 지나친 감시보다 책임 있는 경계와 지원이 중요하다는 점도 알게 되었습니다.\n\n앞으로 아들이 자신의 행동을 정당화하거나 상대방의 경계를 가볍게 여기는 모습을 보이면 가족이라는 이유로 감싸지 않고 분명히 이야기하겠습니다. 위험상황과 생활환경을 스스로 점검하고 어려움이 있을 때 알리도록 돕겠습니다. 가족의 도움만으로 어려운 위험신호가 반복되면 추가 교육이나 상담 등 적절한 도움을 권유하겠습니다.\n\n다시 같은 행동을 하지 않을 책임은 아들 본인에게 있습니다. 가족은 그 책임을 대신하지 않고 교육에서 배운 원칙과 재범방지 계획을 실제 생활에서 지속하도록 지원하겠습니다. 실제로 확인한 변화만을 바탕으로 책임 있게 돕겠습니다.`,
  "digital-sexual-crime": `존경하는 재판장님께.\n\n저는 이번 사건의 교육대상자 김민수의 어머니 김영희입니다. 온라인에서 이루어진 행동이라도 상대방의 사생활과 권리를 침해할 수 있는 심각한 행동이라는 점을 가족도 가볍게 여기지 않습니다.\n\n저도 현재 연계된 성범죄 재범방지 가족교육을 통해 동의 없는 촬영·저장·전송·공유의 위험과 디지털 환경에서의 경계 존중을 배웠습니다. 무조건 휴대전화를 감시하기보다 교육대상자가 올바른 디지털 이용원칙을 스스로 지키고 위험한 온라인 환경을 피하도록 지원하겠습니다.\n\n문제행동을 온라인이라는 이유로 축소하거나 합리화하지 않겠습니다. 위험한 충동이나 환경이 반복되면 가족에게 알리고 필요한 추가 교육이나 상담을 권유하도록 돕겠습니다. 다시 같은 행동을 하지 않을 책임은 아들 본인에게 있으며, 가족은 그 책임 있는 변화를 지속하도록 지원하겠습니다. 실제로 확인한 사실과 변화만을 바탕으로 작성합니다.`,
  violence: `존경하는 재판장님께.\n\n저는 이번 사건의 교육대상자 김민수의 어머니 김영희입니다. 어떠한 갈등이나 감정적인 이유도 폭력적 행동을 정당화할 수 없으며, 가족이라는 이유로 잘못을 감싸거나 가볍게 생각해서는 안 된다고 생각합니다.\n\n저도 폭력범죄 재범방지 가족교육에 참여하여 분노와 갈등이 높아졌을 때 어떻게 행동하고 조절하는지가 중요하다는 점을 배웠습니다. 언성이 높아지고 감정적으로 흥분한 상태에서 대화를 이어가는 것이 위험신호가 될 수 있고, 가족은 거리두기와 진정의 시간을 지원해야 한다는 점을 알게 되었습니다.\n\n앞으로 감정이 높아지면 대화와 접촉을 중단하고 현장에서 벗어나 진정한 뒤 다시 대화하도록 돕겠습니다. 음주나 심한 스트레스 상황에서는 직접 대면해 해결하려 하지 않도록 함께 살피겠습니다. 폭력적인 언행을 정당화하거나 책임을 돌리면 가족이라는 이유로 동조하지 않겠습니다. 반복되거나 어려우면 추가 교육이나 상담을 권유하겠습니다.\n\n다시 폭력을 사용하지 않을 책임은 아들 본인에게 있습니다. 가족은 그 책임을 대신하지 않지만 위험상황을 인식하고 거리두기·감정조절·비폭력적 문제해결을 실천하도록 지원하겠습니다.`,
  "property-crime": `존경하는 재판장님께.\n\n저는 이번 사건의 교육대상자 김민수의 어머니 김영희입니다. 경제적 어려움이 있었다고 하더라도 타인의 재산을 침해하는 행동은 정당화될 수 없으며, 가족이라는 이유로 잘못을 축소해서는 안 된다는 점을 분명히 인식하고 있습니다.\n\n저도 재산범죄 재범방지 가족교육에 참여하여 경제적 위험상황과 잘못된 판단을 돌아보고, 건전한 경제생활과 책임 있는 의사결정을 가족이 어떻게 지원할지 배웠습니다.\n\n앞으로 중요한 금전문제나 새로운 채무가 생기면 혼자 판단하지 않고 가족과 먼저 상의하겠습니다. 수입과 지출을 함께 점검하고, 빠르게 돈을 벌 수 있다는 제안이나 불법·불명확한 경제활동은 거절하도록 지원하겠습니다. 경제적 위기에는 합법적인 해결방법을 우선하고 필요한 경우 관련 도움을 권유하겠습니다.\n\n타인의 재산권을 침해하지 않고 책임 있는 결정을 내릴 책임은 아들 본인에게 있습니다. 가족은 그 책임 있는 변화를 지속하도록 돕고, 잘못을 합리화하거나 위험한 판단을 반복하면 가족이라는 이유로 감싸지 않겠습니다.`,
  "alcohol-drug": petitionExamples["alcohol-drug"],
};

function Field({ label, wide = false }: { label: string; wide?: boolean }) {
  return (
    <label className={wide ? "block md:col-span-2" : "block"}>
      <span className="mb-2 block text-base font-extrabold leading-7 text-[#173968]">
        {label}
      </span>
      <input className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#2457C5]" />
    </label>
  );
}
function Area({ label, rows = 4 }: { label: string; rows?: number }) {
  return (
    <label className="block">
      <span className="mb-2 block text-base font-extrabold leading-7 text-[#173968]">
        {label}
      </span>
      <textarea
        rows={rows}
        className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 leading-6 outline-none focus:border-[#2457C5]"
      />
    </label>
  );
}

export default function FamilyDocumentsPage() {
  const [key, setKey] = useState<FamilyCourseKey>("dui");
  const [tab, setTab] = useState<"petition" | "plan">("petition");
  const [access, setAccess] = useState<"loading" | "allowed" | "denied">(
    "loading",
  );
  const course = useMemo(
    () => familyCourses.find((item) => item.key === key)!,
    [key],
  );
  const example = planExamples[key];
  useEffect(() => {
    void (async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const courseId = params.get("courseId") || "";
        const matched = familyCourses.find(
          (item) => item.courseId === courseId,
        );
        if (!matched) {
          setAccess("denied");
          return;
        }
        setKey(matched.key);
        const user = await requireAuthenticatedUser();
        const rows = await getVerifiedUserEnrollments(user, courseId, {
          lookup: "direct",
        });
        const enrollment = rows.find(
          (row) => row.courseId === courseId && isEnrollmentActive(row),
        ) as ((typeof rows)[number] & { planId?: string }) | undefined;
        const plan = String(enrollment?.planId || "");
        setAccess(
          enrollment &&
            (plan === "family-practice" ||
              plan === "family-counseling" ||
              plan === "included-family-course")
            ? "allowed"
            : "denied",
        );
      } catch {
        setAccess("denied");
      }
    })();
  }, []);
  if (access !== "allowed")
    return (
      <main className="min-h-screen bg-[#F4F7FB]">
        <div className="mx-auto max-w-xl px-5 py-24 text-center">
          <h1 className="text-2xl font-black text-[#173968]">
            {access === "loading"
              ? "제공자료 이용 권한을 확인하고 있습니다."
              : "가족교육 실천형 제공자료입니다."}
          </h1>
          {access === "denied" ? (
            <p className="mt-4 break-keep font-medium leading-7 text-slate-600">
              가족교육 실천형 또는 가족참여 심리상담 종합과정의 활성 수강권으로
              로그인한 뒤 마이페이지에서 이용해 주세요.
            </p>
          ) : null}
        </div>
      </main>
    );
  return (
    <main className="min-h-screen bg-[#F4F7FB] text-slate-900">
      <div className="mx-auto max-w-5xl px-4 py-10 print:max-w-none print:p-0">
        <header className="rounded-3xl bg-[#173968] p-7 text-white print:bg-white print:text-black">
          <p className="text-sm font-black text-blue-200 print:text-black">
            가족교육 제공자료
          </p>
          <h1 className="mt-2 text-3xl font-black">가족 재범방지 문서센터</h1>
          <p className="mt-3 font-medium text-blue-50 print:text-black">
            가족이 실제로 확인한 사실과 재범방지 실천을 직접 정리하는 교육용
            문서입니다.
          </p>
        </header>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 print:hidden">
          <select
            value={key}
            onChange={(e) => setKey(e.target.value as FamilyCourseKey)}
            className="min-h-12 rounded-xl border border-slate-300 bg-white px-4 font-bold"
          >
            {familyCourses.map((item) => (
              <option key={item.key} value={item.key}>
                {item.title}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setTab("petition")}
              className={`min-h-12 rounded-xl px-3 font-black ${tab === "petition" ? "bg-[#173968] text-white" : "border bg-white"}`}
            >
              탄원서 작성·예시
            </button>
            <button
              onClick={() => setTab("plan")}
              className={`min-h-12 rounded-xl px-3 font-black ${tab === "plan" ? "bg-[#173968] text-white" : "border bg-white"}`}
            >
              가족 실천계획서
            </button>
          </div>
        </div>
        {tab === "petition" ? (
          <article className="mt-6 space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <h2 className="text-2xl font-black text-[#173968]">
              {course.petitionTitle}
            </h2>
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h3 className="font-black">작성 전 안내</h3>
              <p className="mt-3 whitespace-pre-line break-keep text-base font-medium leading-7">
                {notice}
              </p>
            </section>
            {[
              "STEP 1. 탄원서 작성 전 확인사항",
              "STEP 2. 탄원서에 포함하면 좋은 내용",
            ].map((title, i) => (
              <section key={title}>
                <h3 className="text-lg font-black">{title}</h3>
                <ul className="mt-3 space-y-2">
                  {(i === 0
                    ? [
                        "작성하는 내용이 실제로 직접 확인한 사실인지 점검합니다.",
                        "확인되지 않은 합의·피해회복·치료·상담·금주·취업·봉사활동 등을 작성하지 않습니다.",
                        "평소 착한 사람이라는 말이나 단순한 선처 요청만으로 끝내지 않습니다.",
                      ]
                    : petitionPoints[key]
                  ).map((item) => (
                    <li key={item} className="flex gap-2 leading-6">
                      <b className="text-[#2457C5]">✓</b>
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <section>
              <h3 className="text-lg font-black">STEP 3. 가상사례</h3>
              <div className="mt-3 grid gap-3 rounded-xl bg-slate-50 p-5 text-base leading-7">
                <p>
                  <b>교육대상자:</b> 김민수
                </p>
                <p>
                  <b>탄원인:</b> 김영희
                </p>
                <p>
                  <b>관계:</b> 모
                </p>
                <p className="mt-2 leading-6">
                  김민수는 사건 이후 자신의 행동과 재범 위험요인을 돌아보고
                  재범방지교육에 참여하고 있습니다. 가족인 김영희도 가족교육에
                  참여하여 위험요인과 가족의 책임 있는 지원방법을
                  학습하였습니다.
                </p>
              </div>
            </section>
            <section>
              <h3 className="text-lg font-black">STEP 4. 완성형 탄원서 예시</h3>
              <div className="mt-3 whitespace-pre-line rounded-xl border border-slate-200 p-5 text-[17px] leading-8">
                {approvedFamilyPetitionExamples[key] || petitionExamplesV2[key]}
              </div>
            </section>
            <section>
              <h3 className="text-lg font-black">STEP 5. 문단별 작성 포인트</h3>
              <ol className="mt-3 space-y-2">
                {[
                  "탄원인의 신원 및 교육대상자와의 관계",
                  "사건 이후 가족이 바라본 태도와 반성",
                  "문제행동 또는 재범 위험요인에 대한 가족의 이해",
                  "현재 실제로 확인하고 있는 변화와 재범방지 노력",
                  "가족이 함께 실천할 구체적인 관리·지원방법",
                  "가족의 책임 있는 지원의지와 탄원 취지",
                ].map((item, i) => (
                  <li
                    key={item}
                    className="rounded-lg bg-slate-50 p-3 font-semibold"
                  >
                    {i + 1}. {item}
                  </li>
                ))}
              </ol>
            </section>
            <section className="space-y-4">
              <h3 className="text-lg font-black">STEP 6. 직접 작성하기</h3>
              {[
                "1문단: 탄원인의 신원 및 관계",
                "2문단: 사건 이후 태도와 반성",
                "3문단: 재범 위험요인에 대한 이해",
                "4문단: 실제 변화와 재범방지 노력",
                "5문단: 구체적인 가족 관리·지원방법",
                "6문단: 책임 있는 지원의지와 탄원 취지",
              ].map((label) => (
                <Area key={label} label={label} />
              ))}
            </section>
          </article>
        ) : (
          <article className="mt-6 space-y-7 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <h2 className="text-2xl font-black text-[#173968]">
              {course.planTitle}
            </h2>
            <section className="grid gap-4 md:grid-cols-2">
              <Field label="가족 수강자 성명" />
              <Field label="생년월일" />
              <Field label="교육대상자 성명" />
              <Field label="관계" />
              <Field label="교육과정명" />
              <Field label="작성일" />
            </section>
            <Area
              label="1. 가족교육을 통해 이해한 점 — 이번 가족교육을 통해 교육대상자의 재범 위험과 가족의 역할에 대해 새롭게 알게 된 점을 작성해주세요."
              rows={5}
            />
            <section>
              <h3 className="font-black">
                2. 우리 가족이 주의해야 할 재범 위험상황
              </h3>
              <div className="mt-3 rounded-xl bg-blue-50 p-5 text-base leading-7">
                <b>추천 예시:</b> {example.risks.join(" · ")}
              </div>
              <div className="mt-4 space-y-4">
                {Array.from({ length: 5 }, (_, i) => (
                  <div
                    key={i}
                    className="grid gap-3 rounded-xl border p-4 md:grid-cols-2"
                  >
                    <Field label={`${i + 1}. 위험상황`} />
                    <Field label="왜 위험한가" />
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h3 className="font-black">
                3. 위험상황 발생 시 가족의 대응계획
              </h3>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                <Area label="IF — 이러한 상황이 발생하면" />
                <Area label="THEN — 우리 가족은 이렇게 대응하겠습니다." />
              </div>
            </section>
            <section>
              <h3 className="font-black">4. 가족의 구체적인 실천목표</h3>
              <div className="mt-3 rounded-xl bg-blue-50 p-5 text-base leading-7">
                <b>추천 예시:</b> {example.actions.join(" · ")}
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <Field label="실천목표" />
                <Field label="구체적인 행동" />
                <Field label="실천빈도" />
                <Field label="확인방법" />
                <Field label="가족의 지원방법" wide />
              </div>
            </section>
            <section>
              <h3 className="font-black">5. 기간별 실천계획</h3>
              <div className="mt-4 space-y-4">
                {["1개월", "3개월", "6개월 이상"].map((period) => (
                  <div key={period} className="rounded-xl border p-4">
                    <h4 className="font-black text-[#173968]">{period}</h4>
                    <div className="mt-3 grid gap-3 md:grid-cols-3">
                      <Field label="목표" />
                      <Field label="구체적인 행동" />
                      <Field label="점검방법" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
            <Area
              label="6. 계획대로 되지 않을 때의 대응 — 실천계획이 지켜지지 않거나 재범 위험이 높아졌다고 판단될 경우 우리 가족은 어떻게 대응할 것인지 작성해주세요."
              rows={5}
            />
            <section className="rounded-xl border-2 border-[#173968] p-5">
              <h3 className="font-black">7. 가족의 다짐</h3>
              <p className="mt-3 break-keep leading-7">
                가족이라는 이유로 잘못된 행동을 감싸거나 문제를 축소하지 않고,
                교육대상자가 재범방지 노력을 지속할 수 있도록 책임 있는 관심과
                지원을 이어가겠습니다.
              </p>
              <div className="mt-5 flex flex-wrap gap-5">
                <label>
                  <input type="checkbox" /> 위 내용을 확인하고 다짐합니다.
                </label>
                <span>서명: ____________________</span>
              </div>
            </section>
            {familyPracticeExamples[key] ? (
              <section className="break-inside-avoid rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-7">
                <h3 className="text-xl font-black text-[#173968]">작성 예시</h3>
                <p className="mt-4 whitespace-pre-wrap break-words text-[17px] leading-8">
                  {familyPracticeExamples[key]}
                </p>
              </section>
            ) : null}
          </article>
        )}
        <div className="mt-6 flex justify-end print:hidden">
          <button
            onClick={() => window.print()}
            className="min-h-12 rounded-xl bg-[#173968] px-6 font-black text-white"
          >
            인쇄 · PDF 저장
          </button>
        </div>
      </div>
    </main>
  );
}
