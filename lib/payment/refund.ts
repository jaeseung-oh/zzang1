import { duiPreventionCourseProduct } from "@/lib/course/product";

export type RefundCalculationResult = {
  refundable: boolean;
  refundAmount: number;
  reason: string;
  unusedLessons: number;
  completedLessons: number;
  refundUnitAmount: number;
  providedEducationAmount: number;
  needsManualReview: boolean;
  serviceSummary: string[];
};

type CalculateRefundOptions = {
  totalAmount: number;
  totalLessons: number;
  completedLessons: number;
  purchasedAt?: string | Date | null;
  expiresAt?: string | Date | null;
  certificateIssued?: boolean;
  paymentStatus?: string | null;
  educationAmount?: number;
  combinedServices?: boolean;
  consultationStarted?: boolean;
  consultationCompleted?: boolean;
  counselingOpinionStarted?: boolean;
  counselingOpinionGenerated?: boolean;
  petitionStarted?: boolean;
  petitionGenerated?: boolean;
};

function toTime(value?: string | Date | null) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  const time = date.getTime();
  return Number.isFinite(time) ? time : null;
}

export function calculateRefundAmount({
  totalAmount,
  totalLessons,
  completedLessons,
  expiresAt,
  certificateIssued = false,
  paymentStatus = "paid",
  educationAmount = totalAmount,
  combinedServices = false,
  consultationStarted = false,
  consultationCompleted = false,
  counselingOpinionStarted = false,
  counselingOpinionGenerated = false,
  petitionStarted = false,
  petitionGenerated = false,
}: CalculateRefundOptions): RefundCalculationResult {
  const safeTotalLessons = Math.max(0, Math.floor(totalLessons));
  const safeCompletedLessons = Math.min(safeTotalLessons, Math.max(0, Math.floor(completedLessons)));
  const safeEducationAmount = Math.max(0, Math.min(totalAmount, educationAmount));
  const refundUnitAmount = safeTotalLessons > 0 ? Math.round(safeEducationAmount / safeTotalLessons) : 0;
  const unusedLessons = Math.max(0, safeTotalLessons - safeCompletedLessons);
  const providedEducationAmount = safeTotalLessons > 0 ? Math.round((safeEducationAmount * safeCompletedLessons) / safeTotalLessons) : 0;
  const educationRefundAmount = Math.max(0, safeEducationAmount - providedEducationAmount);
  const unallocatedCombinedAmount = combinedServices ? Math.max(0, totalAmount - safeEducationAmount) : 0;
  const hasStartedCombinedService = consultationStarted || consultationCompleted || counselingOpinionStarted || counselingOpinionGenerated || petitionStarted || petitionGenerated;
  const refundAmount = combinedServices ? educationRefundAmount + (hasStartedCombinedService ? 0 : unallocatedCombinedAmount) : educationRefundAmount;
  const expiresTime = toTime(expiresAt);
  const serviceSummary = [
    consultationCompleted ? "유선 심리상담 완료" : consultationStarted ? "유선 심리상담 진행 중" : "유선 심리상담 미제공",
    counselingOpinionGenerated ? "상담의견서 발급 완료" : counselingOpinionStarted ? "상담의견서 작성 중" : "상담의견서 미제공",
    petitionGenerated ? "기관 탄원서 발급 완료" : petitionStarted ? "기관 탄원서 작성 중" : "기관 탄원서 미제공",
  ];
  const result = (refundable: boolean, amount: number, reason: string, needsManualReview = combinedServices): RefundCalculationResult => ({ refundable, refundAmount: amount, reason, unusedLessons, completedLessons: safeCompletedLessons, refundUnitAmount, providedEducationAmount, needsManualReview, serviceSummary: combinedServices ? serviceSummary : [] });

  if (paymentStatus !== "paid") {
    return result(false, 0, "결제내역이 정상 결제 상태가 아닙니다.", false);
  }

  if (expiresTime !== null && expiresTime < Date.now()) {
    return result(false, 0, "수강기간이 경과했습니다. 관계 법령과 실제 서비스 제공 범위를 확인해 최종 환불 여부를 판단합니다.");
  }

  if (certificateIssued && !combinedServices) {
    return result(false, 0, "교육 수료 후 발급자료 이용 이력이 있습니다. 관계 법령에 따라 최종 환불 범위를 판단합니다.", false);
  }

  if (safeCompletedLessons >= safeTotalLessons) {
    if (combinedServices) return result(true, hasStartedCombinedService ? 0 : unallocatedCombinedAmount, `온라인 교육 ${safeTotalLessons}강 제공 완료. 상담·맞춤문서의 실제 제공단계를 별도 확인해야 합니다.`);
    return result(false, 0, `전체 ${safeTotalLessons}강 제공 완료 상태입니다. 관계 법령에 따라 최종 환불 범위를 판단합니다.`, false);
  }

  if (unusedLessons <= 0 || refundAmount <= 0) {
    return result(false, 0, "자동 산정 가능한 미제공 강의가 없습니다. 관계 법령에 따라 최종 환불 범위를 판단합니다.");
  }

  return result(true, refundAmount, combinedServices
    ? `${safeCompletedLessons === 0 ? "온라인 교육 미수강" : `미수강 ${unusedLessons}강`} 기준 임시 산정이며 상담·맞춤문서 제공단계 확인이 필요합니다.`
    : safeCompletedLessons === 0 ? "관계 법령상 청약철회 가능 기간 내 전액 환불 검토" : `미수강 ${unusedLessons}강 기준 환불 가능`);
}

export function calculateDuiCourseRefund(completedLessons: number, purchasedAt?: string | Date | null, expiresAt?: string | Date | null, certificateIssued = false, paymentStatus = "paid") {
  return calculateRefundAmount({
    totalAmount: duiPreventionCourseProduct.price,
    totalLessons: duiPreventionCourseProduct.totalLessons,
    completedLessons,
    purchasedAt,
    expiresAt,
    certificateIssued,
    paymentStatus,
  });
}
