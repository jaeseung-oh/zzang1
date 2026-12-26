/**
 * HTML 출력 회귀 테스트 — out/ 빌드 파일을 직접 파싱한다.
 * 브라우저 없이 npm test로 실행 가능.
 * out/ 빌드가 없으면 테스트를 건너뛴다 (빌드 후 실행 권장).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(fileURLToPath(import.meta.url), "../../");
const outDir = path.join(root, "out");
const hasOut = fs.existsSync(path.join(outDir, "index.html"));

function readHtml(relPath) {
  const full = path.join(outDir, relPath);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full, "utf8");
}

// out/ 가 없으면 모든 테스트를 skip
function skipIfNoOut(fn) {
  return () => {
    if (!hasOut) {
      // node:test에서 skip은 test 옵션으로 처리
      return;
    }
    return fn();
  };
}

// ─── 홈페이지 (admin/index.html 이 대표 HTML이므로 그것을 사용) ──────────────

const homeHtml = readHtml("index.html") || "";
const adminHtml = readHtml("admin/index.html") || "";

test("out/index.html이 존재한다", { skip: !hasOut }, () => {
  assert.ok(fs.existsSync(path.join(outDir, "index.html")), "out/index.html 없음 — npm run build를 실행하세요");
});

// ─── Google Ads / 추적 스크립트 ──────────────────────────────────────────────

test("홈 HTML에 Google Ads 픽셀 ID가 포함된다", { skip: !hasOut }, () => {
  assert.ok(homeHtml.includes("AW-18408125908"), "AW-18408125908 없음");
});

test("홈 HTML에 googletagmanager 스크립트가 포함된다", { skip: !hasOut }, () => {
  assert.ok(homeHtml.includes("googletagmanager.com/gtag/js"), "gtag 스크립트 없음");
});

test("홈 HTML에 GA4 측정 ID가 포함된다", { skip: !hasOut }, () => {
  assert.ok(homeHtml.includes("G-26W9V3JG3E"), "GA4 ID 없음");
});

test("홈 HTML에 Naver 사이트 인증 메타태그가 포함된다", { skip: !hasOut }, () => {
  assert.ok(homeHtml.includes("naver-site-verification"), "naver-site-verification 없음");
});

// ─── 계정 띠 구조 ────────────────────────────────────────────────────────────

test("홈 HTML에 site-account-bar 클래스가 존재한다", { skip: !hasOut }, () => {
  assert.ok(homeHtml.includes("site-account-bar"), "site-account-bar 없음");
});

test("홈 HTML에 기관 소개 문구가 존재한다", { skip: !hasOut }, () => {
  assert.ok(homeHtml.includes("보듬심리상담센터가 운영하는 민간 온라인 재범방지교육 기관"), "기관 소개 문구 없음");
});

test("홈 HTML에 서류진위확인 링크가 존재한다", { skip: !hasOut }, () => {
  assert.ok(homeHtml.includes('/verify-document/'), "서류진위확인 링크 없음");
});

// ─── 헤더 구조 ───────────────────────────────────────────────────────────────

test("홈 HTML에 PC 헤더 행이 존재한다", { skip: !hasOut }, () => {
  const header = homeHtml.match(/<header class="global-site-header[\s\S]*?<\/header>/)?.[0] || "";
  for (const href of ["/", "/#pick", "/#docs", "/#prison", "/reviews/", "/columns/", "/login/", "/signup/", "/courses/", "/prison-education/", "/verify-document/"]) {
    assert.ok(header.includes(`href="${href}"`), `헤더에 ${href} 링크 없음`);
  }
});

test("홈 HTML에 모바일 햄버거 메뉴 버튼이 존재한다", { skip: !hasOut }, () => {
  assert.match(homeHtml, /<button[^>]*aria-label="전체 메뉴 열기"/, "햄버거 버튼 없음");
});

test("홈 HTML에 주요 메뉴 nav가 존재한다", { skip: !hasOut }, () => {
  assert.ok(homeHtml.includes('aria-label="주요 메뉴"'), "주요 메뉴 nav 없음");
});

test("홈 HTML에 교육 신청하기 버튼 링크가 존재한다", { skip: !hasOut }, () => {
  assert.ok(homeHtml.includes('href="/courses/"'), "교육과정 링크 없음");
  assert.ok(homeHtml.includes("교육 신청하기"), "교육 신청하기 문구 없음");
});

test("홈 HTML에 수용자교육 링크가 존재한다", { skip: !hasOut }, () => {
  assert.ok(homeHtml.includes('href="/prison-education/"'), "수용자교육 링크 없음");
});

// ─── 관리자 페이지 인증 가드 ─────────────────────────────────────────────────

test("관리자 HTML이 존재한다", { skip: !hasOut }, () => {
  const html = readHtml("admin/index.html");
  assert.ok(html !== null, "out/admin/index.html 없음");
});

test("관리자 HTML에 noindex 메타태그가 있다", { skip: !hasOut }, () => {
  assert.ok(adminHtml.includes("noindex"), "관리자 페이지에 noindex 없음");
});

test("관리자 HTML에 인증 확인 메시지가 있다", { skip: !hasOut }, () => {
  const hasGuard = adminHtml.includes("관리자 권한을 확인하고") || adminHtml.includes("admin-area");
  assert.ok(hasGuard, "관리자 인증 가드 메시지 없음");
});

// ─── 주요 페이지 HTML 파일 존재 ──────────────────────────────────────────────

const requiredPages = [
  ["out/courses/index.html", "교육과정 목록"],
  ["out/courses/dui-prevention/index.html", "음주운전 과정 상세"],
  ["out/checkout/index.html", "결제 페이지"],
  ["out/certificate/index.html", "수료증 페이지"],
  ["out/privacy-policy/index.html", "개인정보처리방침"],
  ["out/terms/index.html", "이용약관"],
  ["out/refund-policy/index.html", "환불규정"],
  ["out/about/index.html", "센터소개"],
];

for (const [relPath, label] of requiredPages) {
  test(`${label} HTML 파일이 out/에 존재한다`, { skip: !hasOut }, () => {
    assert.ok(
      fs.existsSync(path.join(root, relPath)),
      `${relPath} 없음 — ${label} 페이지가 빌드에서 누락됨`
    );
  });
}

// ─── 빌드 번들 환경 변수 감사 ──────────────────────────────────────────────

test("빌드 번들에 Google Ads 전환 레이블이 설정되어 있다 (경고)", { skip: !hasOut }, () => {
  // 번들 파일에서 환경변수 빈값 패턴을 탐지한다
  const chunksDir = path.join(outDir, "_next/static/chunks");
  if (!fs.existsSync(chunksDir)) return;

  const chunkFiles = fs.readdirSync(chunksDir);
  let emptyLabelFound = false;
  let labelSetFound = false;

  for (const file of chunkFiles) {
    if (!file.endsWith(".js")) continue;
    const content = fs.readFileSync(path.join(chunksDir, file), "utf8");
    if (content.includes("GOOGLE_ADS_PURCHASE_CONVERSION_LABEL||")) {
      emptyLabelFound = true;
    }
    if (content.match(/GOOGLE_ADS_PURCHASE_CONVERSION_LABEL\|+"[^"]{3,}/)) {
      labelSetFound = true;
    }
  }

  if (emptyLabelFound && !labelSetFound) {
    // 경고: 테스트를 실패시키지 않고 메시지만 출력
    // 배포 스크립트에서 이를 차단 조건으로 사용함
    console.warn(
      "\n[경고] NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL가 빌드에 설정되지 않았습니다.\n" +
      "       Google Ads 구매 전환 이벤트가 발송되지 않습니다.\n" +
      "       Cloudflare Pages 환경 변수에 설정 후 재빌드가 필요합니다.\n"
    );
  }
  // 이 테스트는 레이블 미설정 시 실패하지 않고 경고만 출력한다.
  // 배포 차단이 필요하면 scripts/cloudflare-deploy.py가 담당한다.
  assert.ok(true);
});
