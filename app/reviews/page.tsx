import type { Metadata } from "next";
import ReviewsBoard from "@/app/reviews/reviews-board";

export const metadata: Metadata = {
  title: "이용후기 | 리셋 재범방지교육센터",
  description: "리셋 재범방지교육센터의 온라인 재범방지교육과 심리상담을 실제로 이용한 회원이 이용 사실 확인 후 직접 작성한 이용후기를 볼 수 있습니다.",
  alternates: { canonical: "/reviews/" },
};

export default function ReviewsPage() {
  return <ReviewsBoard />;
}
