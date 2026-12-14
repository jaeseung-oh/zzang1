import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

// The router (releases/home-cards/worker.js) injects these fragments into live pages, so they must
// follow the same fact list as the site source (docs/seo/SEO_GUIDE.md): there is no exam or
// 시험평가결과서, and no "국내 최대" claim.
test("router-injected fragments make no unsupported claims", () => {
  const dir = new URL("../releases/home-cards/", import.meta.url);
  for (const name of readdirSync(dir).filter((file) => file.endsWith(".txt"))) {
    const text = readFileSync(new URL(name, dir), "utf8");
    assert.doesNotMatch(text, /시험평가|종합평가서|국내\s*최대/, name);
  }
});

test("the injected course-list feature text matches the site source", () => {
  const injected = readFileSync(new URL("../releases/home-cards/course-premium-content.txt", import.meta.url), "utf8");
  const source = readFileSync(new URL("../app/components/course-premium-content.tsx", import.meta.url), "utf8");
  const sentence = "재발방지계획서, 실천계획서, 서약서, 반성문 작성 참고자료 및 교육소감문 등을 통해 자기성찰과 재범방지 노력을 체계적으로 정리할 수 있도록 지원합니다.";
  assert.ok(source.includes(sentence));
  assert.ok(injected.includes(sentence));
});
