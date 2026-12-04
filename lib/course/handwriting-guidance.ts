import type { PreventionDocumentCategory, PreventionDocumentKind } from "./prevention-documents";

const situations: Record<PreventionDocumentCategory, readonly [string, string]> = {
  "corporate-crime": ["증빙 없는 자금집행이나 위법성이 의심되는 지시", "실적 압박과 업무 권한의 집중"],
  "gambling-venue": ["경제적 압박이나 불법 도박 관련 업무 제안", "과거 지인의 재가담 권유"],
  dui: ["차를 가져간 회식, 갑작스러운 술 권유, 귀가가 급했던 상황", "모임 전에 차를 두고 갈지, 대리운전이 잡히지 않으면 어디에 차를 두고 어떻게 귀가할지"],
  "hangover-driving": ["전날 음주 뒤의 출근, 이른 가족 일정, 주차장에 두고 온 차", "술자리 전에 다음 날 이동수단을 정하고, 첫 교통편을 놓쳤을 때 누구에게 알리고 어떤 수단을 이용할지"],
  "unlicensed-driving": ["출근 지각, 가까운 심부름, 가족의 운전 부탁, 면허 상태가 불확실한 날", "면허 상태를 어디에서 확인하고, 운전할 수 없는 기간에 실제로 이용할 교통편이나 동승 방법을 어떻게 마련할지"],
  "reckless-retaliatory-driving": ["끼어들기, 반복 경적, 지각, 피로가 심했던 운전", "언제 추격이나 경적을 멈출지, 차간거리를 어떻게 확보하고 어디에서 쉬어갈지"],
  violence: ["목소리가 커지거나 상대에게 다가가고 싶었던 갈등", "언쟁을 어느 신호에서 끝내고, 어느 안전한 장소로 이동해 누구에게 도움을 요청할지"],
  "domestic-violence": ["말을 끊거나 통제하려는 생각이 들었던 가족 갈등, 음주나 피로가 겹친 때", "위협적인 말을 언제 중단하고 어떻게 안전하게 거리를 둘지, 상대가 원하지 않는 연락 없이 어디에 도움을 요청할지"],
  "school-violence": ["친구들이 웃고 동조하던 자리, 단체 대화방, 반복한 별명이나 놀림", "어떤 말과 공유를 멈출지, 참여를 요구받으면 어떻게 빠져나오고 어느 교사나 보호자에게 알릴지"],
  fraud: ["물건 상태·수익·상환 가능성을 충분히 설명하지 않은 거래", "입금이나 계약 전에 어떤 정보를 확인해 상대에게 알리고, 확인이 안 되면 언제 거래를 보류할지"],
  "property-crime": ["남의 물건을 옮기거나 맡겨진 회비·자금을 다루던 때, 승인 없이 사용하려던 순간", "누구의 권한이나 승인이 필요한지 어디에 확인하고, 권한이나 기록이 불분명하면 이체·사용을 어떻게 중단할지"],
  "voice-phishing": ["고액 구직 제안, 메신저로만 받은 업무 지시, 현금이나 타인 계좌를 다뤄 달라는 요청", "업무를 시작하기 전에 어떤 공식 연락처로 확인할지, 확인할 수 없는 현금 전달 요청을 받으면 어디에서 중단할지"],
  gambling: ["급여일, 손실을 만회하고 싶었던 때, 혼자 앱을 열기 쉬운 시간", "어떤 접속·입금 경로를 차단할지, 충동이 올라오면 어떤 활동으로 시간을 보내고 누구에게 알릴지"],
  drug: ["과거 사용 장소나 관련 연락, 스트레스나 고립이 심했던 시간", "위험한 만남이나 장소에 어떻게 거리를 둘지, 다시 사용하고 싶은 마음이 들면 어떤 상담·지원 경로에 연락할지"],
  "sexual-offense": ["상대의 망설임이나 거절, 음주 또는 지위 차이가 있었던 상황", "상대의 자발적 의사가 불분명할 때 어떤 행동을 바로 멈추고 어떻게 거리를 둘지"],
  "digital-sexual-crime": ["사진·영상의 촬영이나 전달, 단체방에서 성적 자료를 접한 상황", "동의나 권한이 확인되지 않을 때 어떤 촬영·열람·공유를 중단하고, 재접근을 막기 위해 어떤 이용 습관을 바꿀지"],
  prostitution: ["관련 연락이나 검색을 시작했던 시간, 장소 또는 감정 상태", "검색이나 예약에 앞서 무엇을 멈출지, 같은 시간에 할 대체 활동과 도움을 받을 곳을 어떻게 정할지"],
  "digital-crime": ["타인의 계정이나 파일을 열거나 정보를 저장·전달하기 직전", "현재 이용 권한을 어디에서 확인하고, 불명확하면 어떤 접근·전송을 중단할지"],
  "defamation-insult": ["감정이 격해진 게임 채팅, 단체방 조롱, 불만을 바로 후기로 쓰려던 때", "어떤 문장을 게시하지 않을지, 사실을 확인할 시간을 얼마나 둘지, 어떤 공식 경로로 문제를 제기할지"],
  "obstruction-public-duty": ["교통단속, 민원 지연, 안내나 제재에 억울함이 올라왔던 순간", "말과 움직임을 언제 멈추고 거리를 둘지, 어떤 말로 근거와 이의제기 방법을 물을지"],
  "legal-compliance-awareness": ["일정이나 이익 때문에 규칙 확인을 건너뛰고 싶었던 업무나 일상", "무슨 기준을 확인할지, 판단이 어려우면 어디에 문의하고 답변을 받기 전 무엇을 보류할지"],
};

type Topic = "purpose" | "facts" | "effects" | "risk" | "thought" | "learning" | "action" | "proof" | "review" | "closing";

function chooseTopic(text: string, section: string, kind: PreventionDocumentKind, index: number): Topic {
  if (/위험요인|위험 요인|유발 요인|유발요인|경고 신호/.test(section)) return "risk";
  if (/이행점검|이행 점검|실천 여부|점검표|기록 방법/.test(section)) return "review";
  if (/향후 다짐|마무리|결론/.test(section)) return "closing";
  if (/그 뒤.{0,80}(하였|했|적어|물었)|이미 (했|이행|실천|완료)|(?:상담|교육|기록|조치)(?:를|을)? (받았|예약했|시작했|마쳤|받고 있)|현재.{0,45}(있습니다|했습니다)/.test(text)) return "proof";
  if (/점검|이행/.test(section) && /횟수|주 단위|주\s*\d|매주|매일|30일|기록|확인|점검표/.test(text) && /이행|목표|기간|유지|기록/.test(section)) return "review";
  if (/앞으로|하겠습니다|하지 않겠습니다|정하겠습니다|계획입니다/.test(text) && /대신|중단|멈추|거절|차단|확인|연락|기록|예약|점검|계획|지원|이용|준수|지키|거리|참여|보류/.test(text)) return "action";
  if (/^(?:이번 |관련 )?교육(?:에서|을 통해|을 받으며)|강의에서 (?:배운|기억)/.test(text)) return "learning";
  if (/ABC(?:DE)?\b|자동적?\s*(?:사고|생각)|인지왜곡|합리화|‘[^’]+’는 생각|“[^”]+”는 생각/.test(text)) return "thought";
  if (/배웠|학습했|알게 되었|교육을 통해|교육을 받으며|기억에 남/.test(text)) return "learning";
  if (/피해자|피해학생|상대방의 안전|타인의 (?:안전|권리)|실제 피해/.test(text)) return "effects";
  if (/당시|사건 경위|제가 한 행동|실제 행동/.test(text)) return "facts";
  if (/위험|유발|신호/.test(section) || /위험신호|유발 상황|충동이/.test(text)) return "risk";
  if (/^(?:\d+[.)]\s*)?(작성 (?:목적|취지)|서두)/.test(section)) return "purpose";

  const defaults: Record<PreventionDocumentKind, Topic[]> = {
    "prevention-plan": ["purpose", "risk", "action", "review"],
    "action-plan": ["action", "risk", "review", "proof"],
    pledge: ["purpose", "action", "review", "closing"],
    "education-review": ["learning", "thought", "effects", "action"],
    "reflection-guide": ["facts", "thought", "effects", "learning", "action", "closing"],
  };
  return defaults[kind][index % defaults[kind].length];
}

function getParagraphFocus(text: string, category: PreventionDocumentCategory) {
  if (/대리운전|대중교통|택시|교통편|이동수단/.test(text)) return "이동 계획은 출발지와 도착지, 실제 이용할 수단을 적으세요. 예약이 안 되거나 막차를 놓치면 차를 어디에 두고 어떻게 이동할지도 정하세요.";
  if (/수면|커피|샤워|잠을 잤|잔류 알코올/.test(text) && (category === "dui" || category === "hangover-driving")) return "전날 술자리와 다음 날 첫 일정을 함께 놓고 생각해 보세요. 당시 운전해도 된다고 여긴 근거가 무엇이었고 교육 뒤 그 기준을 어떻게 바꿨는지 적으세요.";
  if (/연락을 (?:하지|중단)|반복 연락|접근금지|안전조치/.test(text)) return "연락하거나 찾아가고 싶은 상황에서 쓸 대안을 적으세요. 상대방과의 거리나 연락 제한을 지키면서 상담자나 다른 지원 창구에 도움을 요청하는 방법을 정하세요.";
  if (/호흡|심장|목소리|언성|몸의 긴장/.test(text)) return "자신이 가장 먼저 알아챌 수 있는 신호를 하나 고르세요. 그 신호에서 입을 다물기, 자리에서 물러나기, 대화를 중단한다는 짧은 말을 하기 중 실제 할 수 있는 행동을 적으세요.";
  if (/차단|앱|대화방|알림/.test(text)) return "바꾸려는 접근 경로를 하나 정하고 바뀐 설정이나 습관이 실제로 유지되는지 확인할 때를 적으세요. 본인이나 다른 사람의 계정·연락처 등 상세 정보는 넣을 필요가 없습니다.";
  if (/사과|합의|피해회복|용서/.test(text)) return "사과나 피해회복은 실제 이뤄진 범위만 적으세요. 상대가 사과를 받아들였는지 확인되지 않았다면 상대의 반응을 대신 쓰지 말고, 본인이 앞으로 지킬 행동을 적으세요.";
  if (/돈|송금|입금|인출|상환|예산/.test(text) && /한도|확인|기록|보류|예산/.test(text)) return "금전 관련 기준은 거래 전에 무엇을 확인할지, 확인이 안 되면 어느 단계에서 멈출지를 적으세요. 액수나 한도를 쓰려면 현재 생활비나 소득 범위에서 실천할 수 있는 값으로 정하세요.";
  if (/상담|지원기관|전문가/.test(text)) return "실제 참여했다면 일시와 그 뒤 달라진 행동을 하나 적으세요. 아직 시작하지 않았다면 어디에 언제 문의할지, 첫 연락이 닿지 않으면 무엇을 할지 적으세요.";
  return "";
}

export function getHandwritingGuidance(category: PreventionDocumentCategory, kind: PreventionDocumentKind, text: string, section: string, index: number, note?: string) {
  const [situation, action] = situations[category];
  const topic = chooseTopic(text, section, kind, index);
  const focus = getParagraphFocus(text, category) || (note ? getParagraphFocus(note, category) : "");
  const useFocus = (fallback: string) => focus || fallback;

  if (topic === "purpose") return index % 2 === 0
    ? "이 자료를 쓰게 된 계기와 교육 후 바꾸고 싶은 행동을 한 가지씩 적으세요. 강의에서 어떤 설명을 듣고 그 행동을 다시 보게 됐는지 본인의 말로 짧게 이어 쓰세요."
    : `${situation} 중 반복되기 쉬운 장면을 하나 골라 이 계획의 목표를 적으세요. 그 장면이 다시 생겼을 때 예전과 어떤 선택이 달라져야 하는지 한 문장으로 써보세요.`;

  if (topic === "facts") return `직접 보고 들은 사실과 자신이 고른 행동을 짧게 나눠 쓰세요. ${situation} 중 실제로 비슷한 일이 있었다면 멈추거나 확인할 수 있었던 순간을 한 가지 적으세요. 기억이 흐리거나 다투는 내용은 예시를 빌려 확정하지 마세요.`;
  if (topic === "effects") return `당시 행동의 영향을 적을 때에는 직접 확인한 피해와 교육을 듣고 생각해 본 위험을 구분하세요. ${useFocus("상대가 어떻게 느꼈는지 단정하지 말고, 앞으로 상대의 안전이나 권리를 위해 본인이 중단할 행동을 하나 적으세요.")}`;
  if (topic === "risk") return `${situation} 중 앞으로도 생길 수 있는 장면을 하나만 고르세요. ${useFocus("그 장면에서 가장 먼저 알아차릴 수 있는 신호와, 신호가 왔을 때 예전과 달리 무엇을 멈출지 적으세요.")}`;
  if (topic === "thought") return `당시 속으로 했던 말이 기억나면 짧게 옮기고 그 말이 행동에 어떤 영향을 줬는지 적으세요. ${useFocus("강의에서 배운 점을 바탕으로 다음에 같은 생각이 떠오르면 스스로 먼저 물을 질문을 하나 적으세요.")}`;
  if (topic === "learning") return `강의에서 본인이 기억하는 설명이나 사례 하나를 고르세요. 듣기 전에는 무엇을 기준으로 판단했고, 듣고 나서 어느 기준이 달라졌는지 한 문장씩 써보세요. ${useFocus("그 기준을 이미 적용해 본 일이 있으면 한 장면을, 아직 기회가 없었다면 처음 적용할 상황을 적으세요.")}`;
  if (topic === "action") {
    const starter = kind === "pledge"
      ? "이 약속이 필요한 이유를 교육에서 배운 점과 연결해 한 줄 적고, 반복하지 않을 행동과 그 대신 할 행동을 정하세요."
      : kind === "action-plan"
        ? "이 행동을 처음 실행할 날짜나 다음 일정, 위험 신호 직후의 첫 행동을 적으세요. 그 방법을 쓸 수 없을 때의 대안도 정하세요."
        : "강의에서 배운 방법 중 이 문단의 계획에 적용할 한 가지를 적으세요. 비슷한 상황에서 예전과 달리 가장 먼저 할 행동을 써보세요.";
    return `${starter} ${useFocus(`다음 질문에 본인의 말로 답해 보세요. ${action}?`)}`;
  }
  if (topic === "proof") return `교육 뒤 실제로 달라진 행동 하나를 골라 언제부터 어떻게 해봤는지 적으세요. ${useFocus("해본 횟수나 기록이 있다면 그에 맞춰 쓰고, 준비만 했거나 아직 시작하지 않은 일은 현재 상태와 다음 일정으로 적으세요.")}`;
  if (topic === "review") return "실천 여부를 언제, 무엇을 보고 확인할지 정하세요. 매주를 기준으로 삼는다면 요일을 정해 위험한 장면과 그때 실제로 한 행동을 한 줄씩 적으세요. 계획을 지키기 어려웠던 날에는 다음에 바꿀 행동 하나도 남기세요.";
  return "마지막에는 앞으로 지키고 싶은 약속 가운데 가장 먼저 실행할 한 가지만 본인의 말로 적으세요. 언제 시작할지, 잘 안 될 때 누구나 어느 기관에 도움을 요청할지 써보세요.";
}

type WritingBlock = {
  text: string;
  section: string;
  index: number | null;
  note: boolean;
  heading: boolean;
};

export function splitWritingExample(text: string, reflection: boolean): WritingBlock[] {
  const blocks: WritingBlock[] = [];
  let section = "";
  let reflectionBody = false;
  let index = 0;
  const listItem = /^(?:[-•●]\s|[①-⑳]|[가-하]\.\s|\d+[.)]\s|(?:하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉)\.\s|(?:첫|둘|셋|넷|다섯)째[,，])/;
  const push = (value: string, annotated = false, heading = false, note = false) => {
    const previous = blocks.at(-1);
    if (annotated && previous && previous.index !== null && previous.section === section &&
        listItem.test(previous.text) && listItem.test(value)) {
      previous.text += "\n" + value;
      return;
    }
    blocks.push({ text: value, section, index: annotated ? index++ : null, note, heading });
  };

  for (const paragraph of text.trim().split(/\n\s*\n/)) {
    if (/^\[작성 메모\]/.test(paragraph)) {
      push(paragraph, false, false, true);
      continue;
    }
    let lines: string[] = [];
    const flush = () => {
      if (!lines.length) return;
      const value = lines.join("\n");
      const annotatable = (!reflection || reflectionBody) &&
        /[가-힣].{10,}/.test(value) && !/^(?:□|본 자료는|아래 예시는|참고용)/.test(value) &&
        !/[?？]$/.test(value);
      push(value, annotatable);
      lines = [];
    };

    for (const line of paragraph.split("\n")) {
      const value = line.trim();
      const letterHeading = /^반\s*성\s*문$/.test(value);
      const isHeading = /^\d+[.)]\s*[^.!?]{2,50}$/.test(value) || letterHeading;
      const isMetadata = /^(?:작성일|작성자|성명|생년월일|직업|가족관계|전력|사건|사건 후 조치|유의사항)\s*[:：]|^20[○_\d]|^존경하는/.test(value);
      if (isHeading || isMetadata) {
        flush();
        if (letterHeading) {
          reflectionBody = true;
          index = 0;
        } else if (/^(?:20[○_\d]|작성(?:일|자)\s*[:：]|\d+\. .+(?:교육|가상사례)$)/.test(value)) {
          reflectionBody = false;
        }
        if (isHeading) section = value;
        push(value, false, isHeading);
      } else {
        lines.push(value);
      }
    }
    flush();
  }
  return blocks;
}
