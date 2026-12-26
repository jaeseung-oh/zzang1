/** 19900101 typed by the member → 1990-01-01, only when it is a real past date. */
export function parseBirthDate(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 8) return "";
  const [year, month, day] = [Number(digits.slice(0, 4)), Number(digits.slice(4, 6)), Number(digits.slice(6))];
  const date = new Date(year, month - 1, day);
  if (year < 1900 || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day || date > new Date()) return "";
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

export function formatBirthDateInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)].filter(Boolean).join("-");
}

export function readableBirthDate(value: string) {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${year}년 ${Number(month)}월 ${Number(day)}일` : value;
}

export const BIRTH_DATE_ERROR = "숫자 8자리로 적어 주세요. 예: 19900101";
