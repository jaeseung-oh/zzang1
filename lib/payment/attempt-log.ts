// Times of each step of one payment attempt, for the admin page 결제 시도 기록.
// Sends only steps, product, method and a failure code: no name, phone, e-mail, birth date, card data or token.
// Every failure here is ignored, because the record must never hold up a payment.
import type { User } from "firebase/auth";
import { paymentConfig } from "@/lib/payment/config";

export type PaymentStage = "page_enter" | "ready" | "click" | "window_requested" | "window_opened" | "cancelled" | "failed" | "timeout" | "sdk_failed" | "order_failed";
type Details = { productId?: string; method?: string; failureCode?: string };

export const paymentApiUrl = (path: string) => paymentConfig.confirmUrl.replace(/\/api\/payments\/confirm$/, path);

export function createPaymentAttempt(attemptId: string) {
  const stages: Partial<Record<PaymentStage, number>> = {};
  let details: Details = {};
  let sent = 0;
  return {
    id: attemptId,
    mark(stage: PaymentStage, more: Details = {}) {
      stages[stage] ??= Date.now();
      details = { ...details, ...more };
    },
    send(user: User | null) {
      const count = Object.keys(stages).length;
      if (!user || count === sent) return;
      sent = count;
      const body = JSON.stringify({ attemptId, stages, ...details });
      void user.getIdToken().then((token) => fetch(paymentApiUrl("/api/payments/attempt-event"), {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body,
      })).catch(() => undefined);
    },
  };
}
