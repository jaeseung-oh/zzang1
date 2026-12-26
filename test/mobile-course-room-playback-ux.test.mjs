import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const courseRoom = await readFile(new URL("../app/course-room/page.tsx", import.meta.url), "utf8");

test("mobile course room keeps a prominent playback action within reach", () => {
  assert.match(courseRoom, /className=\{styles\.yellowButton\}[^>]*onClick=\{handlePlaySelectedLesson\}/);
  assert.match(courseRoom, /강의 보기/);
  assert.match(courseRoom, /이어서 보기/);
  assert.match(courseRoom, /selectedModule\?\.title/);
});

test("lesson selection and playback actions move users directly to the player", () => {
  assert.match(courseRoom, /playerSectionRef\.current\?\.scrollIntoView\(\{ behavior: "smooth", block: "start" \}\)/);
  assert.match(courseRoom, /ref=\{playerSectionRef\}/);
  assert.match(courseRoom, /const handlePlaySelectedLesson = \(\) =>/);
});

test("the mobile playback action uses the existing player APIs", () => {
  assert.match(courseRoom, /Promise\.resolve\(player\.play\(\)\)/);
  assert.match(courseRoom, /void player\.play\(\)\.catch/);
});
