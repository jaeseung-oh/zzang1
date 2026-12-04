import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const courseRoom = await readFile(new URL("../app/course-room/page.tsx", import.meta.url), "utf8");

test("course playback snapshots are isolated by user and course", () => {
  assert.match(courseRoom, /course-room-progress:\$\{userId\}:\$\{courseId\}/);
  assert.match(courseRoom, /snapshot\.userId === userId/);
});

test("page exit stores the active playback position in the full local snapshot", () => {
  assert.match(courseRoom, /lastPlaybackPositionSeconds: progress\.currentTime/);
  assert.match(courseRoom, /moduleProgress: nextModuleProgress/);
  assert.match(courseRoom, /window\.addEventListener\("pagehide", handlePageExit\)/);
  assert.match(courseRoom, /document\.addEventListener\("visibilitychange", handleVisibilityChange\)/);
});

test("resume chooses the latest local or server lesson and position", () => {
  assert.match(courseRoom, /const localIsNewest = Boolean/);
  assert.match(courseRoom, /localIsNewest \? local\?\.selectedModuleId : remote\?\.lastLessonId/);
  assert.match(courseRoom, /preferLocalPlaybackPosition && localItem/);
});
