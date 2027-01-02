import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const header = fs.readFileSync(new URL("../app/components/global-site-header.tsx", import.meta.url), "utf8");
const authNav = fs.readFileSync(new URL("../app/components/auth-nav.tsx", import.meta.url), "utf8");
const accountBarCss = fs.readFileSync(new URL("../app/components/account-bar.css", import.meta.url), "utf8");

// ─── 헤더 구조 (2026-12-26 개편) ─────────────────────────────────────────────

test("헤더의 직계 자식에 site-account-bar가 있어 라우터가 계정 띠를 중복으로 넣지 않는다", () => {
  assert.match(header, /<header [^>]*>\s*\{\/\*[^]*?\*\/\}\s*<div className=\{`site-account-bar /);
  assert.ok(header.includes("account-bar.css"), "account-bar.css import 없음");
});

test("상단에는 로그인, 전체 메뉴에는 회원 메뉴 전체가 있다", () => {
  assert.match(header, /<AuthNav variant="siteHeader"/);
  assert.match(header, /<AuthNav variant="menu"/);
  const top = authNav.slice(authNav.indexOf('variant === "siteHeader"'), authNav.indexOf('variant === "menu"'));
  assert.match(top, /state\.user\s*\? <Link href="\/dashboard\/"[^>]*>마이페이지[^]*: <Link href="\/login\/"[^>]*>로그인/);
});

test("전체 메뉴: 로그인 상태에 따라 메뉴가 바뀌고 서류진위확인은 항상 보인다", () => {
  const start = authNav.indexOf('variant === "menu"');
  const menu = authNav.slice(start, authNav.indexOf("if (state.loading)", start));
  const [member, guest] = [menu.slice(menu.indexOf("state.user ? ("), menu.indexOf(") : (")), menu.slice(menu.indexOf(") : ("), menu.indexOf(")}\n        <li>"))];
  for (const text of ['href="/dashboard/"', 'href="/certificate/"', "handleLogout", "로그아웃"]) assert.ok(member.includes(text), text);
  for (const text of ['href="/login/"', 'href="/signup/"']) assert.ok(guest.includes(text) && !member.includes(text), text);
  assert.ok(menu.slice(menu.indexOf(")}\n        <li>")).includes('href="/verify-document/"'), "서류진위확인이 조건부로 처리됨");
});

test("전체 메뉴 링크는 열기 전에도 HTML에 있다", () => {
  assert.match(header, /id="site-full-menu" className=\{styles\.menu\} hidden=\{!menuOpen\}/);
  assert.doesNotMatch(header, /menuOpen (?:&&|\?) ?\(?\s*<(?:div|nav|ul)/);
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

test("상단 메뉴는 메인의 영역과 후기, 칼럼으로 연결된다", () => {
  for (const [href, label] of [["/#pick", "교육 신청"], ["/#docs", "받는 자료"], ["/#prison", "수용자 교육"], ["/reviews/", "수강후기"], ["/columns/", "칼럼"]]) {
    assert.ok(header.includes(`{ href: "${href}", label: "${label}" }`), label);
  }
});

test("상단 교육과정 메뉴는 전체 과정 목록을 쓰고 열 때만 만든다", () => {
  assert.match(header, /<Link href="\/courses\/" className="reset-nav-link"[^>]*>교육과정<\/Link>/);
  const menu = header.slice(header.indexOf("{coursesOpen && ("), header.indexOf('id="site-full-menu"'));
  assert.match(menu, /id="site-course-menu"/);
  assert.match(menu, /courseLinks\.map/);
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
