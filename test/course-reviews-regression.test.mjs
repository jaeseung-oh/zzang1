import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const read = (path) => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const sql = read("supabase-course-reviews.sql");
const worker = read("worker.js");
const board = read("app/reviews/reviews-board.tsx");
const reviewCard = read("app/components/review-card.tsx");
const home = read("app/components/home-reviews.tsx");
const header = read("app/components/global-site-header.tsx");
const admin = read("app/admin/reviews/page.tsx");
const adminMenu = read("app/admin/_components/admin-page.tsx");
const globals = read("app/globals.css");

test("reviews use an isolated Supabase table with RLS, immutable usage uniqueness, and public indexes", () => {
  assert.match(sql, /create table if not exists public\.course_reviews/);
  assert.match(sql, /unique \(author_uid, enrollment_reference\)/);
  assert.match(sql, /status in \('pending','approved','rejected','hidden'\)/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.course_reviews from anon, authenticated/);
  assert.match(sql, /where status = 'approved' and deleted_at is null/);
  assert.doesNotMatch(sql, /delete from|truncate|drop table public\.(payments|enrollments|members)/i);
});

test("public review reads expose approved non-deleted rows without private identity fields", () => {
  const start = worker.indexOf("async function handlePublicReviews");
  const end = worker.indexOf("async function handleMyReviews", start);
  const source = worker.slice(start, end);
  assert.match(source, /status=eq\.approved/);
  assert.match(source, /deleted_at=is\.null/);
  assert.doesNotMatch(source, /author_uid|enrollment_reference/);
});

test("education review writes require Firebase auth and a paid, non-revoked enrollment without requiring completion", () => {
  assert.match(worker, /requireReviewUser\(request, env\)/);
  assert.match(worker, /payment_record_id \|\| row\?\.order_id/);
  const eligibilityStart = worker.indexOf("function isPaidReviewEnrollment");
  const eligibilityEnd = worker.indexOf("function getReviewCourseIdentity", eligibilityStart);
  const eligibilitySource = worker.slice(eligibilityStart, eligibilityEnd);
  assert.match(eligibilitySource, /paidReference/);
  assert.match(eligibilitySource, /cancelled/);
  assert.doesNotMatch(eligibilitySource, /completion_status|completion_date|certificate_issued|progress/);
  assert.match(worker, /completedCounselingStatuses/);
  assert.match(worker, /REVIEW_NOT_ELIGIBLE/);
  assert.match(worker, /REVIEW_ALREADY_EXISTS/);
});

test("review writer explains that a paid enrollment, not course completion, is required", () => {
  assert.match(board, /결제한 수강권을 선택하세요/);
  assert.match(board, /작성 가능한 결제 수강권이 없습니다/);
  assert.doesNotMatch(board, /작성 가능한 수료·이용 완료 건/);
});

test("review eligibility resolves each course from trusted product and course ids before stale ledger names", () => {
  assert.match(worker, /function getReviewCourseIdentity/);
  assert.match(worker, /APPLICATION_PRODUCTS\[productId\]/);
  assert.match(worker, /APPLICATION_PRODUCTS\[storedCourseId\]/);
  assert.match(worker, /catalogProduct\?\.displayTitle \|\| catalogProduct\?\.courseTitle \|\| row\?\.course_name/);
  assert.match(worker, /displayTitle: '음주운전 재범방지교육 - 심화이수과정'/);
  assert.match(worker, /select=id,order_id,payment_record_id,course_id,course_name/);
  assert.doesNotMatch(worker.slice(worker.indexOf("async function getReviewEligibility"), worker.indexOf("function publicReviewRow")), /enrollments\?select=[^']*product_id/);
});

test("review API CORS permits owner soft-delete requests", () => {
  assert.match(worker, /Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS'/);
});

test("owners are scoped by verified uid and edits return to approval while deletes remain auditable", () => {
  assert.match(worker, /id=eq\.' \+ encodeURIComponent\(reviewId\) \+ '&author_uid=eq\.' \+ encodeURIComponent\(uid\)/);
  assert.match(worker, /status: 'pending', approved_at: null/);
  assert.match(worker, /status: 'hidden', deleted_at: now/);
  assert.match(worker, /insertReviewAudit/);
  assert.doesNotMatch(worker.slice(worker.indexOf("async function handleDeleteReview"), worker.indexOf("async function reviewFingerprint")), /method: 'DELETE'/);
});

test("review UI is card-first, protects personal data, and contains the exact empty state", () => {
  assert.doesNotMatch(board, /개인정보 확인과 관리자 승인을 마친 후기입니다/);
  assert.match(board, /교육을 이용하면서 도움이 되었던 점을 알려주세요/);
  assert.match(board, /교육내용과 수강 편의성, 수료증·이수증 발급, 재범방지계획서 작성, 심리상담 경험/);
  assert.match(board, /회원님의 후기는 교육과정 선택을 고민하는 다른 이용자에게 도움이 됩니다/);
  assert.match(board, /실명, 연락처, 이메일, 회원정보와 구체적인 사건 내용은 작성하지 마세요/);
  assert.match(board, /아직 등록된 이용후기가 없습니다\. 교육을 이용하신 회원님의 첫 후기를 기다립니다\./);
  assert.match(board, /후기 전체 읽기|ReviewCard/);
  assert.match(reviewCard, /role=\{canExpand \? "button"/);
  assert.match(reviewCard, /review\.content\.trim\(\)\.length > 0/);
  assert.match(reviewCard, /line-clamp-none sm:line-clamp-4/);
  assert.match(reviewCard, /line-clamp-none sm:line-clamp-5/);
  assert.match(reviewCard, /onClick=\{toggleExpanded\}/);
  assert.match(reviewCard, /event\.key === "Enter" \|\| event\.key === " "/);
  assert.match(home, /api\/reviews\?limit=8/);
  assert.match(header, /href: "\/reviews", label: "수강후기"/);
  assert.doesNotMatch(header, /href: "\/#process", label: "이용방법"/);
  assert.match(header, /모바일 빠른 메뉴[^]*grid-cols-5/);
  assert.match(header, /href="\/prison-education"[^]*수용자교육[^]*href="\/reviews"[^]*수강후기/);
  assert.match(header, /href="\/reviews"[^>]*bg-\[#D3B271\][^>]*text-\[#111827\][^>]*>수강후기/);
  assert.match(globals, /\.mobile-quick-links[^{]*\{[^}]*grid-template-columns: repeat\(5, minmax\(0, 1fr\)\) !important/);
});

test("admin review moderation can approve, reject, hide, soft-delete, and filter reports without editing content", () => {
  assert.match(adminMenu, /이용후기 관리/);
  assert.match(admin, /신고 후기만/);
  for (const action of ["approve", "reject", "hide", "delete"]) assert.match(admin, new RegExp(`"${action}"`));
  const actionStart = worker.indexOf("async function handleAdminReviewAction");
  const actionSource = worker.slice(actionStart, worker.indexOf("// Counseling data", actionStart));
  assert.doesNotMatch(actionSource, /title:|content:|public_nickname:/);
  assert.match(actionSource, /requireFirebaseAdmin/);
  assert.match(actionSource, /action === 'delete'/);
  assert.match(actionSource, /deleted_at: now/);
});
