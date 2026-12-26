import { reviewsApiBase, type PublicReview } from "@/lib/reviews/client";

// Reviews on the home page, fetched when the site is built so their text is in the first HTML.
// Text is shown exactly as written. Reviews that mention how a case ended are not put on the home
// page; they stay on /reviews/.
export const HOME_REVIEW_COUNT = 3;
const preferredIds = [
  "5b981126-6191-4cbf-848d-d0ca7a74744b",
  "3043888f-4cdd-4cd1-b89c-c51c9e6111c3",
  "d78a9354-1336-4e89-b7c2-0571f8f5e7db",
];
const mentionsOutcome = /결과|판결|선고|선처|감형|집행유예|기소유예|벌금|무죄|무혐의|불기소|처분|재판|(?:사건|일).{0,8}(?:마쳤|마무리|끝났|해결)/;

export function pickHomeReviews(reviews: PublicReview[]): PublicReview[] {
  const suitable = reviews.filter((review) => !mentionsOutcome.test(review.title + " " + review.content));
  const preferred = preferredIds.flatMap((id) => suitable.find((review) => review.id === id) ?? []);
  return [...preferred, ...suitable.filter((review) => !preferredIds.includes(review.id))].slice(0, HOME_REVIEW_COUNT);
}

export async function getHomeReviews(): Promise<PublicReview[]> {
  try {
    const response = await fetch(reviewsApiBase + "/api/reviews?limit=50", { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return pickHomeReviews((await response.json()).reviews || []);
  } catch (error) {
    // The section then only links to /reviews/. tests/browser/home.spec.ts fails such a release build.
    console.warn("[home] public reviews were not loaded for this build:", error instanceof Error ? error.message : error);
    return [];
  }
}
