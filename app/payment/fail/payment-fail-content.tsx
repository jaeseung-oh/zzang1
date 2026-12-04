"use client";

import Link from "next/link";
import { buttonClass } from "@/app/components/ui/button-styles";
import { useSearchParams } from "next/navigation";
import { getCourseApplyHref } from "@/lib/course/catalog";

const paymentSupportMessage = "결제 실패 시 언제든 고객센터 010-7727-8619로 연락주시면 즉시 조치해드리겠습니다.";
const birthDateMissingDocumentNotice = "출력서류에 생년월일이 미표시되는 경우 마이페이지-회원정보 변경에서 생년월일을 입력하여 주시기 바랍니다.";

function getPaymentFailureDisplayMessage(message: string) {
  if (message.includes("certificateBirthDate is not defined")) return birthDateMissingDocumentNotice;
  return message;
}

export default function PaymentFailContent() {
  const searchParams = useSearchParams();
  const message = getPaymentFailureDisplayMessage(searchParams.get("message") || "");
  const retryHref = getCourseApplyHref(searchParams.get("courseId") || "");

  return (
    <main className="min-h-screen bg-[#f3f6f9] px-4 py-10 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm lg:p-8">
        <h1 className="text-3xl font-bold text-slate-950">결제가 완료되지 않았습니다</h1>
        <p className="mt-4 text-sm leading-7 text-slate-600">
          결제 과정이 취소되었거나 처리 중 오류가 발생했습니다. 내용을 확인한 뒤 다시 시도해 주세요.
        </p>

        <div className="mt-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm leading-7 text-red-700">
          {message || "결제 실패 사유를 확인하지 못했습니다."}
        </div>
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold leading-7 text-amber-900">
          {paymentSupportMessage}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href={retryHref} className={buttonClass("primary", "md", "rounded-full px-6 font-bold")}>
            결제 페이지로 돌아가기
          </Link>
          <Link href="/refund-policy" className={buttonClass("secondary", "md", "rounded-full px-6 font-bold")}>
            환불규정 보기
          </Link>
        </div>
      </div>
    </main>
  );
}
