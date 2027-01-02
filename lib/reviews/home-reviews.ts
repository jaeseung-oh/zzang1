import { reviewsApiBase, type PublicReview } from "@/lib/reviews/client";

// Reviews on the home page, fetched when the site is built so their text is in the first HTML.
// Text is shown exactly as written. Reviews that mention how a case ended are not put on the home
// page; they stay on /reviews/.
// Newest first: three are shown at once, the rest (16 in all) open with the button below them.
export const HOME_REVIEW_COUNT = 3;
export const HOME_REVIEW_MAX = 16;
const mentionsOutcome = /결과|판결|선고|선처|감형|집행유예|기소유예|벌금|무죄|무혐의|불기소|처분|재판|(?:사건|일).{0,8}(?:마쳤|마무리|끝났|해결)/;

export function pickHomeReviews(reviews: PublicReview[]): PublicReview[] {
  return reviews
    .filter((review) => !mentionsOutcome.test(review.title + " " + review.content))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, HOME_REVIEW_MAX);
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
