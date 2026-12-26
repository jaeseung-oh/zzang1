import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("home H1 names the service; the emotional line stays as sub-copy", () => {
    const intro = read("app/components/home-premium-intro.tsx");
    assert.match(intro, /<h1 id="home-premium-title"><strong>온라인 재범방지교육<\/strong><span>및 양형자료 준비<\/span><\/h1>/);
    assert.match(intro, /className=\{styles\.heroSubtitle\}>사건 이후, 준비 없이/);
    for (const label of ["교육비", "수강시간", "수료증", "전문교육"]) assert.ok(intro.includes(`label: "${label}"`), label);
    assert.match(intro, /모든 강의를 끝까지 수강하면/);
    assert.doesNotMatch(intro, /\d{2,3},000원/, "price comes from the product table");
    assert.match(read("app/page.tsx"), /<HomePremiumIntro basicPrice=\{basicPrice\} courseCount=\{listedCourses\.length\}>/);
});

test("reviews, columns and FAQ are rendered once on the home page", () => {
    const page = read("app/page.tsx");
    const live = page.replace(/\{false && \([\s\S]*?\n\s{6,8}\)\}/g, "");
    assert.equal((page.match(/<HomeReviews \/>/g) || []).length, 1);
    assert.equal((page.match(/<HomeColumnGuide \/>/g) || []).length, 1);
    assert.doesNotMatch(read("app/components/desktop-home-experience.tsx"), /\{children\}|\{columns\}|FaqAccordion/);
    assert.doesNotMatch(read("app/components/mobile-home-lower-content.tsx"), /\{children\}|\{columns\}/);
    assert.ok(live.includes("<HomeSharedLower"));
});

test("course pages lead with the course name and show time and how to apply", () => {
    const detail = read("app/components/course-detail-redesign.tsx");
    assert.match(detail, /\{course\.title\} 온라인 과정\s*<\/h1>/);
    for (const label of ["교육비", "수강시간", "수강방법", "수료증", "신청방법", "운영"]) assert.ok(detail.includes(`["${label}",`), label);
});

test("low-relevance ad keywords are answered on their course pages without overclaiming", () => {
    const seo = read("lib/seo/course-seo.ts");
    const faq = read("lib/faq/faq-content.ts");
    const block = (slug) => faq.slice(faq.indexOf(`  "${slug}": [`), faq.indexOf("\n  ],\n", faq.indexOf(`  "${slug}": [`)));
    const cases = [
        ["sexual-offense-prevention", /성폭력/, "성폭력 교육 이수증"],
        // 2026-12-13: titles target "○○ 재범방지교육" and "수료증"; "○○예방교육" is answered in the FAQ only.
        ["dui-prevention", /재범방지교육·수료증/, "음주운전 예방교육을 온라인으로"],
        ["drug-addiction-relapse-prevention", /이수증/, "마약 교육 이수증"],
        ["voice-phishing-prevention", /보이스피싱 재범방지교육/, "보이스피싱 교육은"],
        ["unlicensed-driving-prevention", /무면허운전/, "무면허 교육은"],
        ["digital-sexual-crime-prevention", /재범방지교육·수료증/, "디지털성범죄 양형자료"],
    ];
    for (const [slug, titleWord, question] of cases) {
        const entry = seo.slice(seo.indexOf(`"${slug}"`), seo.indexOf("},", seo.indexOf(`"${slug}"`)));
        assert.match(entry.split("\n")[1], titleWord, `${slug} title`);
        assert.ok(block(slug).includes(question), `${slug} FAQ`);
    }
    // Court- or statute-ordered programs are not replaced by this private course.
    for (const slug of ["sexual-offense-prevention", "drug-addiction-relapse-prevention", "dui-prevention", "unlicensed-driving-prevention"]) {
        assert.match(block(slug), /대신할 수 없습니다|대신하지는 않습니다/, slug);
    }
});

test("every course title names 재범방지교육 (or 준법의식 교육) and 수료증, and every page carries the certificate guide", () => {
    const seo = read("lib/seo/course-seo.ts");
    for (const match of seo.matchAll(/^\s+title: `([^`]+)`/gm)) {
        assert.match(match[1], /재범방지|준법의식 교육/, match[1]);
        assert.match(match[1], /수료증/, match[1]);
    }
    const detail = read("app/components/course-detail-redesign.tsx");
    assert.match(detail, /\{course\.title\} 수료증 발급 안내/);
    assert.match(detail, /<CourseCertificateGuide course=\{course\}/);
    // The guide must not suggest a certificate without attending, nor a QR code the certificate does not have.
    assert.match(detail, /교육에 참여하지 않고 수료증만 발급받을 수는 없습니다/);
    assert.doesNotMatch(detail, /QR/);
});

test("lessons complete at 80% watched everywhere the rule is applied or described", () => {
    assert.match(read("lib/course/progress-service.ts"), /const completionThreshold = 80;/);
    assert.match(read("app/course-room/page.tsx"), /const completionThreshold = 80;/);
    assert.match(read("firebase-functions/src/index.ts"), /completionRate >= 80,/);
    const faq = read("lib/faq/faq-content.ts") + read("app/components/course-detail-redesign.tsx");
    assert.doesNotMatch(faq, /95% 이상/);
    assert.match(faq, /80% 이상을 시청하면/);
});
