"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { duiPreventionCourseProduct } from "@/lib/course/product";
import { normalizeCourseDisplayText } from "@/lib/course/display-names";
import {
  counselingEvaluationNoticeText,
  getApplicationProduct,
  isCounselingProductId,
} from "@/lib/course/application-products";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { createPaymentAttempt } from "@/lib/payment/attempt-log";
import { paymentConfig } from "@/lib/payment/config";
import { isPaymentCancel, paymentFailureText } from "@/lib/payment/portone";
import { getPrisonConfirmUrl } from "@/lib/prison/api";
import { ensureCertificateIdentityLock } from "@/lib/firebase/user-profile";
import { invalidateEnrollmentLookupCache } from "@/lib/course/enrollment-service";
import FlowSteps from "@/app/components/flow/flow-steps";
import styles from "@/app/components/flow/flow.module.css";
import { siteInfo } from "@/lib/site-info";
import {
  trackEvent,
  trackGoogleAdsPurchaseConversionOnce,
  trackPurchaseOnce,
} from "@/lib/analytics/ga";
import { queueNaverPurchase } from "@/lib/analytics/naver";
import {
  readStoredAttribution,
  type StoredAttribution,
} from "@/lib/marketing/attribution";
import { getCourseApplyHref } from "@/lib/course/catalog";
import { formatKoreanBankName } from "@/lib/payment/bank-names";

type ConfirmResponse = {
  savedPurchaseId?: string;
  orderId?: string;
  paymentId?: string;
  method?: string;
  status?: string;
  paymentStatus?: string;
  totalAmount?: number;
  naverVerifiedPurchase?: { paymentId: string; orderId: string; amount: number } | null;
  approvedAt?: string;
  expiresAt?: string;
  courseTitle?: string;
  courseId?: string;
  productId?: string;
  productTitle?: string;
  accessStatus?: string;
  educationMode?: string;
  virtualAccount?: {
    bank?: string | null;
    bankCode?: string | null;
    accountNumber?: string | null;
    accountType?: string | null;
    remitteeName?: string | null;
    remitterName?: string | null;
    expiredAt?: string | null;
    issuedAt?: string | null;
  };
  receipt?: {
    url?: string;
  };
};

const CARD_APPROVAL_DELAY_MESSAGE =
  "안녕하세요. 리셋 재범방지교육센터입니다.\n\n결제 과정에서 카드 승인 후 수강권 반영이 지연된 것으로 확인됩니다.\n중복 결제는 하지 말아주시고, 승인 문자 또는 결제 시각을 보내주시면 확인 후 수강권을 즉시 반영해드리겠습니다.\n\n문제가 계속되면 고객센터 010-7727-8619로 연락주시면 즉시 조치해드리겠습니다.\n\n이용에 불편을 드려 죄송합니다.";

const birthDateMissingDocumentNotice =
  "출력서류에 생년월일이 미표시되는 경우 마이페이지-회원정보 변경에서 생년월일을 입력하여 주시기 바랍니다.";

function getPaymentDisplayErrorMessage(message?: string) {
  const raw = String(message || "");
  if (raw.includes("certificateBirthDate is not defined"))
    return birthDateMissingDocumentNotice;
  return raw;
}

async function waitForRetry(attempt: number) {
  await new Promise((resolve) => window.setTimeout(resolve, 900 * attempt));
}

async function fetchJsonWithRetry(
  url: string,
  init: RequestInit,
  attempts = 3,
) {
  let lastError: unknown;
  const method = init.method || "GET";
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, init);
      const responseText = await response.text();
      const payload = responseText
        ? (() => {
            try {
              return JSON.parse(responseText);
            } catch {
              return { raw: responseText };
            }
          })()
        : {};
      if (!response.ok) {
        const error = new Error(
          payload?.message || "결제 검증 처리에 실패했습니다.",
        ) as Error & {
          status?: number;
          payload?: unknown;
          url?: string;
          method?: string;
          responseText?: string;
          attempt?: number;
        };
        error.status = response.status;
        error.payload = payload;
        error.url = url;
        error.method = method;
        error.responseText = responseText;
        error.attempt = attempt;
        console.error("Payment confirm API failed", {
          url,
          method,
          status: response.status,
          responseText,
          payload,
          attempt,
        });
        throw error;
      }
      return payload;
    } catch (error) {
      if (error instanceof TypeError)
        console.error("Payment confirm fetch failed before HTTP response", {
          url,
          method,
          attempt,
          message: error.message,
        });
      lastError = error;
      if (attempt === attempts) break;
      await waitForRetry(attempt);
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("결제 검증 처리에 실패했습니다.");
}

function readMatchingPendingPortOneOrder(paymentId: string) {
  const raw = window.localStorage.getItem("resetedu:pending-portone-order");
  if (!raw) return null;
  try {
    const pending = JSON.parse(raw) as {
      paymentId?: string;
      categoryId?: string;
      productId?: string;
      courseId?: string;
      amount?: number;
      certificateBirthDate?: string;
      birthDate?: string;
      dateOfBirth?: string;
      phoneNumber?: string;
      buyerPhone?: string;
      customerPhone?: string;
      attribution?: StoredAttribution | null;
    };
    return pending.paymentId === paymentId ? pending : null;
  } catch {
    return null;
  }
}

function formatDateTime(value?: string | null) {
  if (!value) return "확인 중";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ko-KR");
}

function formatPaymentMethod(method?: string | null) {
  if (method === "CARD" || method === "PaymentMethodCard")
    return "신용/체크카드";
  if (method === "TRANSFER" || method === "PaymentMethodTransfer")
    return "실시간 계좌이체";
  if (method === "VIRTUAL_ACCOUNT" || method === "PaymentMethodVirtualAccount")
    return "무통장 입금";
  return method || "확인 중";
}

function PortOnePaymentSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code") || "";
  const message = getPaymentDisplayErrorMessage(
    searchParams.get("message") || "",
  );
  const paymentId = searchParams.get("paymentId") || "";
  const recovery = searchParams.get("recovery") === "1";
  const [loading, setLoading] = useState(!code && !message && !recovery);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ConfirmResponse | null>(null);
  const [accountCopied, setAccountCopied] = useState(false);
  const resultProductId =
    result?.productId || searchParams.get("productId") || "";
  const isPrisonResult = result?.educationMode === "correspondence" || resultProductId.startsWith("prison-education-");
  const isCounselingResult =
    isCounselingProductId(resultProductId) ||
    result?.productTitle === "심리상담 종합과정" ||
    String(result?.courseTitle || "").includes("심리상담 종합과정");
  const courseRoomCourseId =
    resultProductId === "drug-addiction-basic" ||
    resultProductId === "drug-addiction-premium"
      ? resultProductId
      : result?.courseId || searchParams.get("courseId") || "";
  const courseRoomHref =
    "/course-room/?v=202607181430" +
    (courseRoomCourseId
      ? "&courseId=" + encodeURIComponent(courseRoomCourseId)
      : "");
  const applicationHref = isPrisonResult ? "/prison-education/" : getCourseApplyHref(
    result?.courseId || searchParams.get("courseId") || "",
  );
  const isAwaitingDeposit =
    result?.paymentStatus === "awaiting_deposit" ||
    result?.status === "awaiting_deposit";
  const virtualAccountBankName = formatKoreanBankName(
    result?.virtualAccount?.bank,
    result?.virtualAccount?.bankCode,
  );
  const verifiedPaymentStatus = String(
    result?.paymentStatus || result?.status || "",
  ).toLowerCase();
  const isVerifiedPaid =
    Boolean(result) &&
    !loading &&
    !error &&
    !isAwaitingDeposit &&
    (verifiedPaymentStatus === "paid" || result?.accessStatus === "active");
  useEffect(() => {
    if (!isVerifiedPaid || !isCounselingResult || !result) return;
    const verifiedOrderId =
      result.orderId || result.savedPurchaseId || result.paymentId || paymentId;
    const counselingParams = new URLSearchParams({ fromPayment: "1" });
    if (verifiedOrderId) counselingParams.set("orderId", verifiedOrderId);
    router.replace(`/counseling/?${counselingParams.toString()}`);
  }, [
    error,
    isAwaitingDeposit,
    isCounselingResult,
    isVerifiedPaid,
    loading,
    paymentId,
    result,
    router,
  ]);
  const copyVirtualAccountNumber = async () => {
    const accountNumber = result?.virtualAccount?.accountNumber;
    if (!accountNumber) return;
    try {
      await navigator.clipboard.writeText(accountNumber);
      setAccountCopied(true);
      window.setTimeout(() => setAccountCopied(false), 1800);
    } catch (copyError) {
      console.error(copyError);
    }
  };

  useEffect(() => {
    if (code || message) {
      trackEvent("payment_fail", { page_location: window.location.origin + "/payment/success/", page_referrer: window.location.origin + "/", page_title: "결제 실패" });
      setLoading(false);
      // Phones come back here from the payment page after a cancel or a failure.
      if (paymentId) void requireAuthenticatedUser().then((user) => {
        const attempt = createPaymentAttempt(paymentId.replace(/^prison-/, ""));
        attempt.mark(isPaymentCancel(code, message) ? "cancelled" : "failed", { failureCode: code });
        attempt.send(user);
      }).catch(() => undefined);
      return;
    }
    if (recovery) {
      setError(CARD_APPROVAL_DELAY_MESSAGE);
      setLoading(false);
      return;
    }
    if (!paymentId) {
      setError(
        "결제번호가 전달되지 않았습니다. 결제내역 확인 후 수강권을 반영할 수 있습니다.",
      );
      setLoading(false);
      return;
    }

    const isPrisonPayment = paymentId.startsWith("prison-");
    const confirmUrl = isPrisonPayment ? getPrisonConfirmUrl(paymentConfig.confirmUrl) : paymentConfig.confirmUrl;
    if (!confirmUrl) {
      setError("결제 검증 Worker URL이 설정되지 않았습니다.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    const syncPayment = async () => {
      try {
        const user = await requireAuthenticatedUser();
        if (!isPrisonPayment) invalidateEnrollmentLookupCache(user.uid);
        const idToken = await user.getIdToken();
        const pending = readMatchingPendingPortOneOrder(paymentId);
        const categoryId =
          pending?.categoryId ||
          searchParams.get("categoryId") ||
          searchParams.get("category") ||
          "";
        const productId =
          pending?.productId || searchParams.get("productId") || "";
        const product = getApplicationProduct(categoryId, productId);
        const confirmedCourseId =
          pending?.courseId ||
          searchParams.get("courseId") ||
          product?.courseId ||
          "";
        if (!categoryId || !productId || !product || !confirmedCourseId) {
          throw new Error(
            "결제 상품 정보를 확인할 수 없어 처리를 중단했습니다. 고객센터로 문의해 주세요.",
          );
        }
        const amount =
          typeof pending?.amount === "number" ? pending.amount : product?.price;
        const attribution =
          readStoredAttribution() || pending?.attribution || null;

        const payload = await fetchJsonWithRetry(confirmUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + idToken,
          },
          body: JSON.stringify({
            paymentId,
            uid: user.uid,
            courseId: confirmedCourseId,
            categoryId,
            productId,
            amount,
            legalDisclaimerAccepted: true,
            finalReviewResponsibilityAccepted: true,
            certificateBirthDate:
              pending?.certificateBirthDate ||
              pending?.birthDate ||
              pending?.dateOfBirth ||
              null,
            birthDate:
              pending?.birthDate ||
              pending?.certificateBirthDate ||
              pending?.dateOfBirth ||
              null,
            dateOfBirth:
              pending?.dateOfBirth ||
              pending?.certificateBirthDate ||
              pending?.birthDate ||
              null,
            phoneNumber: pending?.phoneNumber || pending?.buyerPhone || pending?.customerPhone || null,
            buyerPhone:
              pending?.buyerPhone ||
              pending?.phoneNumber ||
              pending?.customerPhone ||
              null,
            customerPhone:
              pending?.customerPhone ||
              pending?.phoneNumber ||
              pending?.buyerPhone ||
              null,
            attribution,
          }),
        });

        if (!cancelled) {
          setResult(payload);
          if (!isPrisonPayment) invalidateEnrollmentLookupCache(user.uid);
          const isDepositWaiting =
            payload?.paymentStatus === "awaiting_deposit" ||
            payload?.status === "awaiting_deposit";
          const status = payload.paymentStatus || payload.status;
          const isPaidResponse = status ? status === "paid" : !isPrisonPayment && payload.accessStatus === "active";
          const paidAmount = payload.totalAmount;
          if (
            !isDepositWaiting && isPaidResponse && payload.paymentId === paymentId &&
            typeof paidAmount === "number" && Number.isSafeInteger(paidAmount) && paidAmount > 0
          ) {
            void trackGoogleAdsPurchaseConversionOnce({
              transaction_id: payload.paymentId,
              value: paidAmount,
              currency: "KRW",
            });

            // drug-addiction-premium is that course's 심화이수과정.
            const tier = productId.split("-").pop()?.replace("premium", "advanced");
            const tierNames = new Map([
              ["basic", "기본 수료과정"],
              ["advanced", "심화이수과정"],
              ["counseling", "심리상담 종합과정"],
              ["correspondence", "통신교육"],
            ]);
            const tierName = tierNames.get(tier ?? "");
            void trackPurchaseOnce({
              transaction_id: payload.paymentId,
              value: paidAmount,
              currency: "KRW",
              items: [{
                item_id: tierName ? `course-${tier}` : "course-other",
                item_name: tierName || "수강권",
                price: paidAmount,
                quantity: 1,
              }],
            }).then(() => {
              trackEvent("payment_success", {
                page_location: window.location.origin + "/payment/success/",
                page_referrer: window.location.origin + "/",
                page_title: "결제 완료",
                price: paidAmount,
              });
            }).catch(() => {
              // 측정 실패가 결제 완료 처리를 중단하지 않도록 합니다.
            });
          }
          if (!isDepositWaiting) {
            const verifiedPurchase = payload.naverVerifiedPurchase;
            if ((payload.accessStatus === "active" || (payload.educationMode === "correspondence" && payload.paymentStatus === "paid")) && verifiedPurchase?.paymentId === paymentId) {
              queueNaverPurchase(verifiedPurchase);
            }
            if (payload.educationMode !== "correspondence") {
              const entitlementCourseId =
                payload.courseId ||
                pending?.courseId ||
                searchParams.get("courseId") ||
                product?.courseId ||
                duiPreventionCourseProduct.courseId;
              window.localStorage.setItem(
                "resetedu:recent-paid-entitlement",
                JSON.stringify({
                  paymentId: payload.paymentId || paymentId,
                  orderId:
                    payload.orderId || payload.savedPurchaseId || paymentId,
                  courseId: entitlementCourseId,
                  productId: payload.productId || productId,
                  savedAt: new Date().toISOString(),
                }),
              );
            }
          }

          window.localStorage.removeItem("resetedu:pending-portone-order");
        }

        if (
          !(
            payload?.paymentStatus === "awaiting_deposit" ||
            payload?.status === "awaiting_deposit"
          )
        ) {
          try {
            await ensureCertificateIdentityLock({
              uid: user.uid,
              purchaseId:
                payload.savedPurchaseId || payload.orderId || paymentId,
              lockSource: "payment",
            });
          } catch (lockError) {
            console.error(lockError);
          }
        }
      } catch (syncError) {
        console.error(syncError);
        const errorMessage =
          syncError instanceof Error ? syncError.message : "";
        if (errorMessage === "AUTH_LOGIN_REQUIRED") {
          router.replace(
            "/login?next=" +
              encodeURIComponent("/payment/success?" + searchParams.toString()),
          );
          if (!cancelled)
            setError("로그인한 회원만 결제 완료를 계정에 연결할 수 있습니다.");
          return;
        }
        if (!cancelled) {
          // The server's own sentence, never the raw response.
          const rawDetail =
            syncError instanceof Error && "status" in syncError && /[가-힣]/.test(syncError.message)
              ? syncError.message
              : CARD_APPROVAL_DELAY_MESSAGE;
          const detail =
            getPaymentDisplayErrorMessage(rawDetail) ||
            CARD_APPROVAL_DELAY_MESSAGE;
          setError(detail);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void syncPayment();
    return () => {
      cancelled = true;
    };
  }, [code, message, paymentId, recovery, router, searchParams]);

  const orderHref = (() => {
    const params = new URLSearchParams();
    const categoryId = searchParams.get("categoryId") || searchParams.get("category");
    const productId = searchParams.get("productId");
    if (!categoryId || !productId || isPrisonResult || !getApplicationProduct(categoryId, productId)) return applicationHref;
    params.set("categoryId", categoryId);
    params.set("productId", productId);
    return `/checkout/order/?${params}`;
  })();

  if (code || message) {
    return (
      <main className={styles.flow}>
        <div className={styles.narrow}>
          <h1>결제가 되지 않았습니다</h1>
          <p className={styles.errorBox}>{paymentFailureText(code, message)}</p>
          <p className={styles.lead}>고른 교육은 그대로 있습니다. 다시 눌러 결제해 주세요.</p>
          <div className={styles.actions}>
            <Link href={orderHref} className={styles.yellowButton}>다시 결제하기</Link>
            <a href={siteInfo.supportPhoneHref} className={styles.outlineButton}>전화 문의 {siteInfo.supportPhone}</a>
          </div>
          <p><Link href="/refund-policy" className={styles.link}>환불규정 보기</Link></p>
        </div>
      </main>
    );
  }

  const orderTitle = String(normalizeCourseDisplayText(result?.courseTitle || result?.productTitle || duiPreventionCourseProduct.courseTitle));
  const amountText = typeof result?.totalAmount === "number" ? result.totalAmount.toLocaleString("ko-KR") + "원" : "확인 중";

  if (loading || error || !result) {
    return (
      <main className={styles.flow}>
        <div className={styles.narrow}>
          <FlowSteps current={2} />
          <h1>{loading ? "결제 확인 중입니다" : "결제를 아직 확인하지 못했습니다"}</h1>
          {loading ? <p role="status" className={styles.lead}>결제 정보를 확인하는 중입니다. 화면을 닫지 말고 잠시만 기다려 주세요.</p> : null}
          {error ? <p role="alert" className={styles.errorBox}>{error}</p> : null}
          {!loading ? (
            <div className={styles.actions}>
              {paymentId ? <button type="button" onClick={() => window.location.reload()} className={styles.yellowButton}>결제 다시 확인하기</button> : null}
              <a href={siteInfo.supportPhoneHref} className={paymentId ? styles.outlineButton : styles.yellowButton}>전화 문의 {siteInfo.supportPhone}</a>
              <Link href="/dashboard/" className={styles.outlineButton}>내 강의실 확인하기</Link>
            </div>
          ) : null}
        </div>
      </main>
    );
  }

  if (isAwaitingDeposit) {
    const account = result.virtualAccount;
    return (
      <main className={styles.flow}>
        <div className={styles.narrow}>
          <FlowSteps current={2} />
          <h1>입금할 계좌가 나왔습니다</h1>
          <p className={styles.lead}>{isPrisonResult ? "입금이 확인되면 서면교육 신청이 접수됩니다." : "입금이 확인되면 강의가 자동으로 열립니다."}</p>
          <section className={styles.card} aria-label="입금할 계좌">
            <p>{virtualAccountBankName}</p>
            <p className={styles.account}>{account?.accountNumber || "계좌번호 확인 중"}</p>
            {account?.accountNumber ? <div className={styles.actions} style={{ gridTemplateColumns: "1fr" }}><button type="button" onClick={() => void copyVirtualAccountNumber()} className={styles.yellowButton}>{accountCopied ? "복사했습니다" : "계좌번호 복사하기"}</button></div> : null}
            <span role="status" className={styles.srOnly}>{accountCopied ? "계좌번호를 복사했습니다" : ""}</span>
            <dl className={`${styles.facts} ${styles.section}`}>
              <div><dt>입금할 금액</dt><dd>{amountText}</dd></div>
              <div><dt>입금 기한</dt><dd>{formatDateTime(account?.expiredAt)}</dd></div>
              <div><dt>예금주</dt><dd>{account?.remitteeName || "결제창 발급정보 참조"}</dd></div>
              {account?.remitterName ? <div><dt>입금자</dt><dd>{account.remitterName}</dd></div> : null}
              <div><dt>교육</dt><dd>{orderTitle}</dd></div>
              <div><dt>주문번호</dt><dd>{result.orderId || result.paymentId || paymentId}</dd></div>
              <div><dt>결제 서비스</dt><dd>NHN KCP 안전결제</dd></div>
            </dl>
          </section>
          <section className={styles.card} aria-labelledby="deposit-notes">
            <h2 id="deposit-notes">입금 전 꼭 확인해 주세요</h2>
            <ol className={styles.nextList}>
              <li><strong>금액과 계좌번호 확인하기</strong><span>위에 적힌 금액을 그대로 보내 주세요.</span></li>
              <li><strong>기한 안에 보내기</strong><span>기한이 지나면 이 계좌를 쓸 수 없습니다.</span></li>
              <li><strong>입금 확인 기다리기</strong><span>은행 사정에 따라 잠시 걸릴 수 있습니다.</span></li>
            </ol>
          </section>
          <p><Link href="/dashboard/" className={styles.link}>내 강의실로 가기</Link></p>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.flow}>
      <div className={styles.narrow}>
        <FlowSteps current={3} />
        <h1>결제가 끝났습니다</h1>
        {isPrisonResult ? <p className={styles.lead}>서면교육 신청이 접수됐습니다.</p> : isCounselingResult ? <p className={styles.lead}>심리상담 신청 화면으로 이동합니다. {counselingEvaluationNoticeText}</p> : <p className={styles.lead}>지금 바로 강의를 들을 수 있습니다.</p>}
        <div className={styles.actions}>
          {isPrisonResult
            ? <Link href="/prison-education/" className={styles.yellowButton}>수용자교육 안내 보기</Link>
            : <><Link href={courseRoomHref} className={styles.yellowButton}>첫 강의 듣기</Link><Link href="/dashboard/" className={styles.outlineButton}>내 강의실로 가기</Link></>}
        </div>
        {isCounselingResult && isVerifiedPaid ? (
          <p className={styles.noticeBox}><Link href="/counseling/" className={styles.link}>심리상담 요청 및 현황</Link>에서 서면 또는 유선 심리상담 중 원하는 방식을 반드시 신청해 주세요.</p>
        ) : null}
        <section className={styles.card} aria-labelledby="paid-order">
          <h2 id="paid-order">주문 내용</h2>
          <dl className={styles.facts}>
            <div><dt>교육</dt><dd>{orderTitle}</dd></div>
            <div><dt>결제 금액</dt><dd>{amountText}</dd></div>
            <div><dt>결제 방법</dt><dd>{formatPaymentMethod(result.method)}</dd></div>
            {!isPrisonResult ? <div><dt>수강기간</dt><dd>결제일부터 {duiPreventionCourseProduct.durationDays}일</dd></div> : null}
          </dl>
        </section>
        {!isPrisonResult ? (
          <section className={styles.card} aria-labelledby="next-steps">
            <h2 id="next-steps">다음에 할 일</h2>
            <ol className={styles.nextList}>
              <li><strong>강의 듣기</strong><span>강의마다 영상의 80% 이상을 보면 완료로 기록됩니다.</span></li>
              <li><strong>서류 쓰기</strong><span>계획서와 서약서 등은 지금 바로 쓰고 뽑을 수 있습니다.</span></li>
              <li><strong>수료증 뽑기</strong><span>강의를 모두 들으면 수료증이 나옵니다.</span></li>
            </ol>
          </section>
        ) : null}
      </div>
    </main>
  );
}

function InvalidPaymentSuccessContent() {
  return (
    <main className={styles.flow}>
      <div className={styles.narrow}>
        <h1>결제 정보가 없습니다</h1>
        <p className={styles.lead}>교육을 고른 뒤 결제해 주세요. 이 화면에서는 수강권을 만들거나 바꾸지 않습니다.</p>
        <div className={styles.actions}>
          <Link href="/courses/" className={styles.yellowButton}>교육 고르기</Link>
          <Link href="/dashboard/" className={styles.outlineButton}>내 강의실 확인하기</Link>
        </div>
      </div>
    </main>
  );
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  if (
    searchParams.get("paymentId") ||
    searchParams.get("code") ||
    searchParams.get("message")
  )
    return <PortOnePaymentSuccessContent />;
  return <InvalidPaymentSuccessContent />;
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className={styles.flow}><div className={styles.narrow}><p role="status">결제 정보를 불러오는 중입니다.</p></div></main>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
