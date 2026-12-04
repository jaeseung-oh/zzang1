import { paymentConfig } from "@/lib/payment/config";
import { requireAuthenticatedUser } from "@/lib/firebase/session";

export type PublicReview = {
  id: string;
  courseId: string;
  courseName: string;
  publicNickname: string;
  title: string;
  content: string;
  rating: number | null;
  createdAt: string;
  updatedAt: string;
};

export type ReviewEligibility = {
  enrollmentReference: string;
  courseId: string;
  courseName: string;
  serviceType: "education" | "counseling";
  completedAt: string | null;
  alreadyReviewed: boolean;
  existingReviewId: string | null;
};

export type MyReview = {
  id: string;
  enrollment_reference: string;
  course_id: string;
  course_name: string;
  public_nickname: string;
  title: string;
  content: string;
  rating: number | null;
  status: "pending" | "approved" | "rejected" | "hidden";
  rejection_reason?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export const reviewsApiBase = paymentConfig.confirmUrl.replace(/\/api\/payments\/confirm$/, "");

export async function reviewApi(path: string, init: RequestInit = {}, authenticated = false) {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (authenticated) {
    const user = await requireAuthenticatedUser();
    headers.set("Authorization", `Bearer ${await user.getIdToken()}`);
  }
  const response = await fetch(reviewsApiBase + path, { ...init, headers, cache: "no-store" });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || "요청을 처리하지 못했습니다.");
  return payload;
}
