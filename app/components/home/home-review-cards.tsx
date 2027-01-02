"use client";

import { useEffect, useState } from "react";
import { reviewApi, type PublicReview } from "@/lib/reviews/client";
import { HOME_REVIEW_COUNT, pickHomeReviews } from "@/lib/reviews/home-reviews";
import styles from "./home.module.css";

function ReviewList({ reviews }: { reviews: PublicReview[] }) {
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

// The cards come from the build, so their text is in the first HTML. After loading, the current public
// reviews replace them: new ones appear, and edited or withdrawn ones do not wait for the next release.
export default function HomeReviewCards({ reviews: built }: { reviews: PublicReview[] }) {
  const [reviews, setReviews] = useState(built);
  useEffect(() => {
    reviewApi("/api/reviews?limit=50").then((data) => {
      if (data.reviews?.length) setReviews(pickHomeReviews(data.reviews));
    }).catch(() => {});
  }, []);
  const rest = reviews.slice(HOME_REVIEW_COUNT);
  return (
    <>
      <ReviewList reviews={reviews.slice(0, HOME_REVIEW_COUNT)} />
      {rest.length > 0 && (
        <details className={styles.more}>
          <summary>후기 더보기</summary>
          <ReviewList reviews={rest} />
        </details>
      )}
    </>
  );
}
