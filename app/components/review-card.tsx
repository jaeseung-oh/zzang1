"use client";

import { useState } from "react";
import type { PublicReview } from "@/lib/reviews/client";

export default function ReviewCard({ review, compact = false }: { review: PublicReview; compact?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  // 모바일에서는 짧은 글도 줄바꿈에 따라 line-clamp에 걸릴 수 있으므로
  // 모든 정상 후기 카드를 펼칠 수 있게 한다.
  const canExpand = review.content.trim().length > 0;
  const toggleExpanded = () => {
    if (canExpand) setExpanded((value) => !value);
  };
  return (
    <article
      role={canExpand ? "button" : undefined}
      tabIndex={canExpand ? 0 : undefined}
      aria-expanded={canExpand ? expanded : undefined}
      aria-label={canExpand ? `${review.title} 후기 ${expanded ? "접기" : "전체 읽기"}` : undefined}
      onClick={toggleExpanded}
      onKeyDown={(event) => {
        if (canExpand && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          toggleExpanded();
        }
      }}
      className={`flex h-full flex-col rounded-[24px] bg-white p-5 text-[#102A43] shadow-[0_18px_50px_rgba(15,42,67,.12)] transition sm:p-6 ${canExpand ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_22px_55px_rgba(15,42,67,.18)] focus:outline-none focus:ring-4 focus:ring-[#7EA5E5]/50" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#64748B]">
        <time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString("ko-KR")}</time>
        <span>{review.publicNickname || "익명"}</span>
      </div>
      <p className="mt-4 text-xs font-black text-[#2457C5]">{review.courseName}</p>
      <h3 className="mt-2 break-keep text-lg font-black leading-7 text-[#102A43]">{review.title}</h3>
      {review.rating ? <p className="mt-2 text-sm tracking-[.12em] text-[#C08A2E]" aria-label={`만족도 ${review.rating}점`}>{"★".repeat(review.rating)}<span className="text-slate-200">{"★".repeat(5 - review.rating)}</span></p> : null}
      <p className={`mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-[#475569] ${!expanded ? compact ? "line-clamp-none sm:line-clamp-4" : "line-clamp-none sm:line-clamp-5" : ""}`}>{review.content}</p>
      {canExpand ? (
        <span className="mt-4 w-fit text-sm font-black text-[#2457C5] underline decoration-[#9CB7EB] underline-offset-4">
          {expanded ? "접어 보기" : "후기 전체 읽기"}
        </span>
      ) : null}
    </article>
  );
}
