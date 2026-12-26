"use client";

import { useEffect, useState } from "react";
import { reviewApi, type PublicReview } from "@/lib/reviews/client";
import styles from "./home.module.css";

const LIMIT = 50;

// The cards come from the build. After loading, a review its writer has since edited or deleted is
// updated or removed, so the page never keeps showing a withdrawn review until the next release.
export default function HomeReviewCards({ reviews: built }: { reviews: PublicReview[] }) {
  const [reviews, setReviews] = useState(built);
  useEffect(() => {
    if (!built.length) return;
    reviewApi(`/api/reviews?limit=${LIMIT}`).then((data) => {
      const live: PublicReview[] = data.reviews || [];
      if (!live.length || live.length >= LIMIT) return;
      setReviews(built.flatMap((review) => live.find((item) => item.id === review.id) ?? []));
    }).catch(() => {});
  }, [built]);
  return (
    <ul className={styles.reviews}>
      {reviews.map((review) => (
        <li key={review.id}>
          <h3>{review.title}</h3>
          <p className={styles.reviewText}>{review.content}</p>
          <p className={styles.reviewSource}>{review.courseName}<br />{review.publicNickname || "익명"} · <time dateTime={review.createdAt}>{review.createdAt.slice(0, 10).replaceAll("-", ".")}</time></p>
        </li>
      ))}
    </ul>
  );
}
