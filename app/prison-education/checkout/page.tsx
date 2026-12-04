import { Suspense } from "react";
import CheckoutContent from "../../checkout/checkout-content";

export default function PrisonCheckoutPage() {
  return (
    <Suspense fallback={<main className="min-h-screen px-4 py-10">수용자교육 신청을 불러오는 중입니다.</main>}>
      <CheckoutContent prisonOnly />
    </Suspense>
  );
}
