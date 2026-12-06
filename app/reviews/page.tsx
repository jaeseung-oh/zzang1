import type { Metadata } from "next";
import ReviewsBoard from "@/app/reviews/reviews-board";

export const metadata: Metadata = {
  title: "이용후기 | 리셋 재범방지교육센터",
  description: "실제 교육과 상담 이용 사실이 확인된 회원이 직접 작성한 이용후기입니다.",
  alternates: { canonical: "/reviews/" },
};

export default function ReviewsPage() {
  return <ReviewsBoard />;
}
