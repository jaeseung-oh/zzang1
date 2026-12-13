import type { Metadata } from "next";
import CheckoutContent from "./checkout-content";

export const metadata: Metadata = {
  title: "수강권 결제 | 리셋 재범방지교육센터",
  description: "선택한 온라인 재범방지교육 수강권의 결제 내용을 확인하는 페이지",
};


export default function CheckoutPage() {
  return <CheckoutContent />;
}
