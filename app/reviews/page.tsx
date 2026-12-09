import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import ReviewsBoard from "@/app/reviews/reviews-board";

export const metadata: Metadata = pageMetadata({
  title: "이용후기 | 리셋 재범방지교육센터",
  description: "온라인 재범방지교육과 심리상담을 이용한 회원이 이용 사실 확인 후 직접 작성한 리셋 재범방지교육센터 이용후기입니다.",
  path: "/reviews/",
});

export default function ReviewsPage() {
  return <ReviewsBoard />;
}
