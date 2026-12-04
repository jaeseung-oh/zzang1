import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const courseRoom = await readFile(new URL("../app/course-room/page.tsx", import.meta.url), "utf8");

test("mobile course room keeps a prominent playback action within reach", () => {
  assert.match(courseRoom, /fixed inset-x-0 bottom-0[\s\S]*md:hidden/);
  assert.match(courseRoom, /바로 재생하기/);
  assert.match(courseRoom, /이어서 재생하기/);
  assert.match(courseRoom, /selectedModule\.title/);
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
