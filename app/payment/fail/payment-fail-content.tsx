"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import styles from "@/app/components/flow/flow.module.css";
import { getApplicationProduct } from "@/lib/course/application-products";
import { getCourseApplyHref } from "@/lib/course/catalog";
import { siteInfo } from "@/lib/site-info";

const birthDateMissingDocumentNotice = "출력서류에 생년월일이 미표시되는 경우 마이페이지-회원정보 변경에서 생년월일을 입력하여 주시기 바랍니다.";

function getPaymentFailureDisplayMessage(message: string) {
  if (message.includes("certificateBirthDate is not defined")) return birthDateMissingDocumentNotice;
  return message;
}

export default function PaymentFailContent() {
  const searchParams = useSearchParams();
  const message = getPaymentFailureDisplayMessage(searchParams.get("message") || "");
  const categoryId = searchParams.get("categoryId") || "";
  const productId = searchParams.get("productId") || "";
  // Back to the same order, so nothing has to be chosen again.
  const studyCourseId = searchParams.get("studyCourseId");
  const orderParams = new URLSearchParams({ categoryId, productId, ...(studyCourseId ? { studyCourseId } : {}) });
  const retryHref = getApplicationProduct(categoryId, productId)
    ? `${categoryId === "prison-education" ? "/prison-education/checkout/" : "/checkout/order/"}?${orderParams}`
    : getCourseApplyHref(searchParams.get("courseId") || "");

  return (
    <main className={styles.flow}>
      <div className={styles.narrow}>
        <h1>결제가 되지 않았습니다</h1>
        <p className={styles.errorBox}>{message || "결제 실패 사유를 확인하지 못했습니다."}</p>
        <p className={styles.lead}>고른 교육은 그대로 있습니다. 다시 눌러 결제해 주세요.</p>
        <div className={styles.actions}>
          <Link href={retryHref} className={styles.yellowButton}>다시 결제하기</Link>
          <a href={siteInfo.supportPhoneHref} className={styles.outlineButton}>전화 문의 {siteInfo.supportPhone}</a>
        </div>
        <p><Link href="/refund-policy" className={styles.link}>환불규정 보기</Link></p>
      </div>
    </main>
  );
}
