// 교육 검색 연결표. 메인 검색창과 전체 메뉴 검색이 이 파일 하나를 함께 쓴다.
// - 왼쪽은 교육 주소(/courses/주소/), 오른쪽은 그 교육을 찾아 줄 말. 띄어쓰기는 무시된다.
// - 같은 순위로 여러 교육이 나오면 먼저 적힌 교육이 위에 나온다.
// - 여기 없는 말도 교육 이름과 교육 소개의 사건유형으로 찾을 수 있다.
export const courseSearchTerms: Record<string, readonly string[]> = {
  "dui-prevention": ["음주운전", "음주", "만취운전", "음주측정거부", "측정거부", "음주사고", "음주뺑소니", "위험운전치상", "윤창호법", "킥보드음주", "도로교통법"],
  "hangover-driving-prevention": ["숙취운전", "숙취", "다음날운전", "아침음주단속"],
  "unlicensed-driving-prevention": ["무면허운전", "무면허", "면허취소운전", "면허정지운전"],
  "reckless-retaliatory-driving-prevention": ["난폭운전", "보복운전", "급제동", "끼어들기시비"],
  "sexual-offense-prevention": ["성범죄", "강제추행", "성추행", "준강제추행", "강간", "준강간", "유사강간", "지하철성추행", "공중밀집장소추행", "공연음란", "성희롱", "성폭력", "아청법"],
  "digital-sexual-crime-prevention": ["디지털성범죄", "성착취물", "불법촬영", "카촬죄", "카촬", "카메라등이용촬영", "몰카", "딥페이크", "통매음", "통신매체이용음란", "아청물", "불법촬영물", "음란물유포", "음란물소지", "아청법"],
  "prostitution-prevention": ["성매매", "성매수", "조건만남", "성매매알선", "아청법성매매", "아청법"],
  "violence-prevention": ["폭력", "폭행", "상해", "특수폭행", "특수상해", "공동폭행", "쌍방폭행", "폭행치상", "데이트폭력", "협박", "특수협박"],
  "domestic-violence-prevention": ["가정폭력", "부부싸움", "배우자폭행", "아내폭행", "남편폭행", "존속폭행", "가정보호사건"],
  "school-violence-prevention": ["학교폭력", "학폭", "학폭위", "학생폭력", "왕따", "따돌림", "사이버불링"],
  "obstruction-public-duty-prevention": ["공무집행방해", "공집방", "경찰폭행", "경찰관폭행", "구급대원폭행", "관공서소란"],
  "fraud-prevention": ["사기", "사기죄", "중고거래사기", "투자사기", "코인사기", "전세사기", "보험사기", "차용금사기", "대출사기"],
  "voice-phishing-prevention": ["보이스피싱", "보피", "수거책", "현금수거책", "전달책", "인출책", "통장대여", "대포통장", "계좌대여", "전자금융거래법", "중계기"],
  "property-crime-prevention": ["재산범죄", "절도", "특수절도", "상습절도", "도벽", "무인점포절도", "재물손괴", "장물", "점유이탈물횡령"],
  "corporate-crime-prevention": ["횡령", "배임", "업무상횡령", "업무상배임", "배임수재", "담합", "기업범죄", "공금횡령"],
  "gambling-relapse-prevention": ["도박", "상습도박", "온라인도박", "인터넷도박", "도박중독", "바카라", "토토", "스포츠토토", "불법토토"],
  "gambling-venue-prevention": ["도박장개설", "도박개장", "도박공간개설", "도박사이트운영", "총판", "토토총판", "충환전", "홀덤펍", "국민체육진흥법", "토토", "불법토토"],
  "drug-addiction-relapse-prevention": ["마약", "마약류", "필로폰", "대마", "대마초", "케타민", "엑스터시", "졸피뎀", "프로포폴", "던지기", "마약운반", "향정", "마약류관리법"],
  "digital-crime-prevention": ["디지털범죄", "사이버범죄", "해킹", "개인정보유출", "계정도용", "정보통신망법", "업무방해매크로", "매크로업무방해"],
  "defamation-insult-prevention": ["악플", "모욕", "모욕죄", "명예훼손", "사이버명예훼손", "허위사실유포", "악성댓글"],
  "legal-compliance-awareness": ["준법", "준법의식", "준법교육"],
};

// 여러 교육이 함께 나오는 말에 붙는 안내. `list`는 목록 위에, `courses`는 해당 교육 줄에 보인다.
export const courseSearchNotes: Record<string, { list?: string; courses?: Record<string, string> }> = {
  아청법: { list: "행위에 맞는 교육을 고르세요" },
  토토: { courses: { "gambling-relapse-prevention": "이용한 경우", "gambling-venue-prevention": "운영, 총판, 환전을 한 경우" } },
  불법토토: { courses: { "gambling-relapse-prevention": "이용한 경우", "gambling-venue-prevention": "운영, 총판, 환전을 한 경우" } },
};

// 전용 교육이 없는 사건. 비슷한 교육을 억지로 추천하지 않고 준법의식 교육과 전화를 안내한다.
// 연결표에 똑같은 말이 있으면(예: 음주뺑소니) 그 교육이 나온다.
export const casesWithoutCourse = ["스토킹", "아동학대", "뺑소니", "업무방해"];

// 죄명 앞뒤에 붙어도 무시하는 말.
export const courseSearchNoise = ["재범방지교육", "재발방지교육", "재범방지", "재발방지", "집행유예", "양형자료", "수료증", "초범", "재범", "벌금", "교육"];
