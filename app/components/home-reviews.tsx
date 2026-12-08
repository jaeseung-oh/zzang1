"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ReviewCard from "@/app/components/review-card";
import { reviewApi, type PublicReview } from "@/lib/reviews/client";

export default function HomeReviews({ className = "" }: { className?: string }) {
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  // "loading" until the API answers; "error" must not be shown as "no reviews".
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    reviewApi("/api/reviews?limit=8")
      .then((data) => { setReviews(data.reviews || []); setStatus("ready"); })
      .catch(() => { setReviews([]); setStatus("error"); });
  }, []);
  const notice = status === "loading"
    ? "실제 이용회원 후기를 불러오고 있습니다."
    : status === "error"
      ? "후기를 잠시 불러오지 못했습니다. 전체 후기 보기에서 확인해 주세요."
      : "아직 등록된 이용후기가 없습니다. 교육을 이용하신 회원님의 첫 후기를 기다립니다.";
  return (
    <section className={`bg-[#EAF2FF] px-5 py-12 sm:px-6 md:py-16 ${className}`}>
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-xs font-black tracking-[.14em] text-[#2457C5]">REAL REVIEWS</p><h2 className="mt-2 text-2xl font-black text-[#102A43] sm:text-3xl">실제 이용회원 후기</h2></div>
          <Link href="/reviews" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#173968] px-5 text-sm font-black !text-white">전체 후기 보기</Link>
        </div>
        {reviews.length ? <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-4">{reviews.map((review) => <ReviewCard key={review.id} review={review} compact />)}</div> : <p className="mt-7 rounded-2xl border border-[#CAD9EE] bg-white px-5 py-10 text-center text-sm font-bold text-[#475569]" aria-live="polite">{notice}</p>}
      </div>
    </section>
  );
}
