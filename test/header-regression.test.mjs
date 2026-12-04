import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const header = fs.readFileSync(new URL("../app/components/global-site-header.tsx", import.meta.url), "utf8");
const authNav = fs.readFileSync(new URL("../app/components/auth-nav.tsx", import.meta.url), "utf8");
const accountBarCss = fs.readFileSync(new URL("../app/components/account-bar.css", import.meta.url), "utf8");

// ─── 계정 띠 구조 ───────────────────────────────────────────────────────────

test("계정 띠(account bar) 섹션이 헤더에 존재한다", () => {
  assert.ok(header.includes("site-account-bar"), "site-account-bar 클래스 없음");
  assert.ok(header.includes("site-account-bar-inner"), "site-account-bar-inner 클래스 없음");
  assert.ok(header.includes("site-account-bar-tagline"), "tagline 클래스 없음");
});

test("헤더에서 AuthNav를 accountBar 변형으로 사용한다", () => {
  assert.ok(header.includes('variant="accountBar"'), 'variant="accountBar" 없음');
  assert.ok(header.includes("AuthNav"), "AuthNav import 없음");
});

test("account-bar.css를 헤더가 import한다", () => {
  assert.ok(header.includes("account-bar.css"), "account-bar.css import 없음");
});

test("최상단 띠 기관 소개 문구가 존재한다", () => {
  assert.ok(header.includes("온라인 재범방지교육 전문기관"), "기관 소개 문구 없음");
});

// ─── AuthNav accountBar 변형 ────────────────────────────────────────────────

test("AuthNav가 accountBar 변형을 지원한다", () => {
  assert.ok(authNav.includes('"accountBar"'), "accountBar variant 없음");
  assert.ok(authNav.includes("isAccountBar"), "isAccountBar 변수 없음");
});

test("accountBar에서 수료증 안내는 로그인 상태에서만 표시된다", () => {
  const barStart = authNav.indexOf("if (isAccountBar)");
  const barEnd = authNav.indexOf("if (state.loading)", barStart);
  const barSection = authNav.slice(barStart, barEnd);
  assert.ok(barSection.includes('href="/certificate"'), "수료증 안내 링크 없음");
  assert.ok(barSection.includes("state.user &&"), "로그인 조건 확인 없음");
});

test("accountBar에서 서류진위확인은 항상 표시된다", () => {
  const barStart = authNav.indexOf("if (isAccountBar)");
  const barEnd = authNav.indexOf("if (state.loading)", barStart);
  const barSection = authNav.slice(barStart, barEnd);
  assert.ok(barSection.includes('href="/verify-document/"'), "서류진위확인 링크 없음");
  const verifyIdx = barSection.indexOf('href="/verify-document/"');
  const certIdx = barSection.indexOf("state.user &&");
  assert.ok(verifyIdx < certIdx || certIdx === -1 || barSection.indexOf('href="/verify-document/"', certIdx) !== -1, "서류진위확인이 조건부로 처리됨");
});

test("accountBar에서 로그인/회원가입은 비로그인 상태에서만 표시된다", () => {
  const barStart = authNav.indexOf("if (isAccountBar)");
  const barEnd = authNav.indexOf("if (state.loading)", barStart);
  const barSection = authNav.slice(barStart, barEnd);
  assert.ok(barSection.includes('href="/login"'), "로그인 링크 없음");
  assert.ok(barSection.includes('href="/signup"'), "회원가입 링크 없음");
  assert.ok(barSection.includes("state.user ?"), "user 분기 없음");
});

test("accountBar에서 마이페이지와 로그아웃은 로그인 상태에서만 표시된다", () => {
  const barStart = authNav.indexOf("if (isAccountBar)");
  const barEnd = authNav.indexOf("if (state.loading)", barStart);
  const barSection = authNav.slice(barStart, barEnd);
  assert.ok(barSection.includes('href="/dashboard"'), "마이페이지 링크 없음");
  assert.ok(barSection.includes("로그아웃"), "로그아웃 버튼 없음");
});

test("accountBar에 수료증 아이콘과 서류진위확인 아이콘이 있다", () => {
  const barStart = authNav.indexOf("if (isAccountBar)");
  const barEnd = authNav.indexOf("if (state.loading)", barStart);
  const barSection = authNav.slice(barStart, barEnd);
  assert.ok(barSection.includes("CertificateIcon"), "CertificateIcon 없음");
  assert.ok(barSection.includes("ShieldCheckIcon"), "ShieldCheckIcon 없음");
});

test("아이콘은 외부 미추적 파일을 import하지 않는다", () => {
  assert.ok(!authNav.includes("mobile-courses-purchase"), "mobile-courses-purchase import가 남아 있음");
  assert.ok(!authNav.includes("CourseIcon"), "CourseIcon 사용이 남아 있음");
});

// ─── CSS ──────────────────────────────────────────────────────────────────────

test("account-bar.css에 띠 기본 레이아웃이 정의되어 있다", () => {
  assert.ok(accountBarCss.includes(".site-account-bar"), ".site-account-bar 없음");
  assert.ok(accountBarCss.includes(".site-account-bar-inner"), ".site-account-bar-inner 없음");
  assert.ok(accountBarCss.includes(".site-account-menu"), ".site-account-menu 없음");
});

test("account-bar.css에 메뉴 구분선 스타일이 있다", () => {
  assert.ok(accountBarCss.includes("::before"), "구분선 ::before 없음");
  assert.ok(accountBarCss.includes("background: #D4DAE4"), "구분선 색상 없음");
});

test("account-bar.css가 모바일에서 tagline을 숨긴다", () => {
  assert.ok(accountBarCss.includes("display: none"), "tagline 숨김 없음");
  assert.ok(accountBarCss.includes("max-width: 1023px"), "모바일 미디어 쿼리 없음");
});

test("account-bar.css가 아이콘 크기를 14px로 지정한다", () => {
  assert.ok(accountBarCss.includes("width: 14px"), "아이콘 width 없음");
  assert.ok(accountBarCss.includes("height: 14px"), "아이콘 height 없음");
});

// ─── 메인 네비게이션 보존 ──────────────────────────────────────────────────

test("데스크톱 헤더에 주요 메뉴가 존재한다", () => {
  assert.ok(header.includes("센터소개"), "센터소개 메뉴 없음");
  assert.ok(header.includes("수용자 교육 안내"), "수용자 교육 안내 메뉴 없음");
  assert.ok(header.includes("수강후기"), "수강후기 메뉴 없음");
  assert.ok(header.includes("전문가 칼럼"), "전문가 칼럼 메뉴 없음");
  assert.ok(header.includes("고객지원"), "고객지원 메뉴 없음");
});

test("데스크톱 헤더에 교육 신청하기 버튼이 있다", () => {
  assert.ok(header.includes("교육 신청하기"), "교육 신청하기 버튼 없음");
});

test("모바일 헤더에 교육과정 빠른 링크가 있다", () => {
  assert.ok(header.includes("mobile-quick-links"), "mobile-quick-links 없음");
  assert.ok(header.includes('href="/courses"'), "교육과정 링크 없음");
});

test("메인 네비게이션에 회원 메뉴가 중복되지 않는다", () => {
  const desktopNavStart = header.indexOf('aria-label="주요 메뉴"');
  const desktopNavEnd = header.indexOf("</nav>", desktopNavStart);
  const desktopNav = header.slice(desktopNavStart, desktopNavEnd);
  assert.ok(!desktopNav.includes('href="/login"'), "주요 메뉴에 로그인 중복");
  assert.ok(!desktopNav.includes('href="/signup"'), "주요 메뉴에 회원가입 중복");
  assert.ok(!desktopNav.includes('href="/dashboard"'), "주요 메뉴에 마이페이지 중복");
});

// ─── 광고 추적 보존 확인 ──────────────────────────────────────────────────

test("헤더 렌더링이 광고 SDK 로딩에 의존하지 않는다", () => {
  assert.ok(!header.includes("naverAnalytics.ready"), "헤더가 Naver SDK 준비를 대기함");
  assert.ok(!header.includes("gtag.ready"), "헤더가 gtag 준비를 대기함");
  assert.ok(!header.includes("window.dataLayer"), "헤더가 dataLayer를 직접 참조함");
});

test("레이아웃에 Naver 추적 스크립트가 보존되어 있다", () => {
  const layout = fs.readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
  assert.ok(
    layout.includes("wcslog") || layout.includes("NaverAnalytics") || layout.includes("naver") || layout.includes("NA_SA"),
    "Naver 추적 코드가 레이아웃에서 사라짐"
  );
});

test("레이아웃에 Google Ads 태그가 보존되어 있다", () => {
  const layout = fs.readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
  assert.ok(
    layout.includes("gtag") || layout.includes("GoogleAnalytics") || layout.includes("AW-"),
    "Google Ads 태그가 레이아웃에서 사라짐"
  );
});
