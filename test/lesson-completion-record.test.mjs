import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

// 2026-12-29: timers set once kept the first render's lesson list (7 lessons of earlier members instead of 4),
// so a finished course was saved again as unfinished and the certificate stayed locked.
test("lesson timers and the page-exit save use the functions of the latest render", () => {
  const source = read("app/course-room/page.tsx");
  assert.match(source, /latestSaveRef\.current = \{ local: saveCurrentLessonLocally, backup: syncCurrentLessonBackup, persist: persistProgress \}/);
  const intervals = [...source.matchAll(/setInterval\(\(\) => \{([\s\S]*?)\}, \d+\)/g)].map((match) => match[1]);
  assert.equal(intervals.length, 3);
  const exit = source.match(/const handlePageExit = \(\) => \{([\s\S]*?)\n    \};/)[1];
  for (const body of [...intervals, exit]) {
    assert.match(body, /latestSaveRef\.current\./);
    assert.doesNotMatch(body, /(?:saveCurrentLessonLocally|syncCurrentLessonBackup|persistProgress)\(/);
  }
});

test("members' lesson counts always come from the member's own lesson list", () => {
  for (const path of ["app/course-room/page.tsx", "app/dashboard/page.tsx"]) {
    assert.doesNotMatch(read(path), /\bgetCourseModules\(/, path);
  }
  assert.match(read("app/course-room/page.tsx"), /saveCourseProgressSnapshot\([^;]*courseModules,\s*\}\)/);
});

test("only the timer may skip a save while an earlier one waits", () => {
  const source = read("app/course-room/page.tsx");
  assert.match(source, /backupInFlightRef\.current && !options\?\.force/);
  assert.equal(source.match(/syncCurrentLessonBackup\(\{ force: mode !== "auto" \}\)/g).length, 2);
});
