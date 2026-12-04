export type RefundRequestInput = {
  paymentId: string;
  refundAmount: number;
  reason: string;
};

// 회원 화면이나 클라이언트 코드에서 호출하지 않는다.
// 환불 문의를 고객센터에서 확인한 뒤 관리자가 직접 처리하는 운영 원칙을 위해 비활성 상태를 유지한다.
export async function requestRefund(_input: RefundRequestInput) {
  return {
    ok: false,
    disabled: true,
    message: "회원용 자동 환불 및 결제취소 기능은 제공하지 않습니다. 고객센터 접수 후 관리자가 직접 처리합니다.",
  };
}
