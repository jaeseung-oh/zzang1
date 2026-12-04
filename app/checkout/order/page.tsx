import { Suspense } from "react";
import CheckoutContent from "../checkout-content";

export default function CheckoutOrderPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f3f6f9] px-4 py-10 text-slate-950">결제 정보를 확인하는 중입니다...</main>}>
      <CheckoutContent />
    </Suspense>
  );
}
