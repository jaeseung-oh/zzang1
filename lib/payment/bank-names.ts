const KOREAN_BANK_NAMES: Record<string, string> = {
  "001": "한국은행",
  "002": "KDB산업은행",
  "003": "IBK기업은행",
  "004": "KB국민은행",
  "007": "수협은행",
  "011": "NH농협은행",
  "020": "우리은행",
  "023": "SC제일은행",
  "027": "한국씨티은행",
  "031": "iM뱅크(대구은행)",
  "032": "부산은행",
  "034": "광주은행",
  "035": "제주은행",
  "037": "전북은행",
  "039": "경남은행",
  "045": "새마을금고",
  "048": "신협",
  "050": "저축은행",
  "071": "우체국",
  "081": "하나은행",
  "088": "신한은행",
  "089": "케이뱅크",
  "090": "카카오뱅크",
  "092": "토스뱅크",
  BANK_OF_KOREA: "한국은행",
  KDB: "KDB산업은행",
  KOREA_DEVELOPMENT_BANK: "KDB산업은행",
  IBK: "IBK기업은행",
  INDUSTRIAL_BANK_OF_KOREA: "IBK기업은행",
  KOOKMIN: "KB국민은행",
  KB: "KB국민은행",
  KB_KOOKMIN: "KB국민은행",
  SUHYUP: "수협은행",
  NH_NONGHYUP: "NH농협은행",
  NH: "NH농협은행",
  NONGHYUP: "NH농협은행",
  LOCAL_NONGHYUP: "지역농축협",
  WOORI: "우리은행",
  SC: "SC제일은행",
  STANDARD_CHARTERED: "SC제일은행",
  CITI: "한국씨티은행",
  DAEGU: "iM뱅크(대구은행)",
  DGB: "iM뱅크(대구은행)",
  BUSAN: "부산은행",
  GWANGJU: "광주은행",
  JEJU: "제주은행",
  JEONBUK: "전북은행",
  KYONGNAM: "경남은행",
  KFTC: "금융결제원",
  KFCC: "새마을금고",
  SAEMAUL: "새마을금고",
  SHINHYUP: "신협",
  CREDIT_UNION: "신협",
  SAVINGS_BANK: "저축은행",
  EPOST: "우체국",
  POST_OFFICE: "우체국",
  POST: "우체국",
  HANA: "하나은행",
  SHINHAN: "신한은행",
  K_BANK: "케이뱅크",
  KAKAO: "카카오뱅크",
  KAKAO_BANK: "카카오뱅크",
  TOSS: "토스뱅크",
  TOSS_BANK: "토스뱅크",
  NATIONAL_FORESTRY_COOPERATIVE_FEDERATION: "산림조합중앙회",
};

export function formatKoreanBankName(
  bank?: string | null,
  bankCode?: string | null,
) {
  const values = [bank, bankCode]
    .map((value) => String(value || "").trim())
    .filter(Boolean);

  for (const value of values) {
    if (/[가-힣]/.test(value)) return value;
    const normalized = value
      .toUpperCase()
      .replace(/^BANK[_ -]/, "")
      .replace(/[ -]+/g, "_");
    if (KOREAN_BANK_NAMES[normalized]) return KOREAN_BANK_NAMES[normalized];
    if (KOREAN_BANK_NAMES[value]) return KOREAN_BANK_NAMES[value];
  }

  return "은행 정보 확인 중";
}
