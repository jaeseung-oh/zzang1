import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const examples = fs.readFileSync("lib/daily-reflection/examples.ts", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");
const sql = fs.readFileSync("supabase-daily-reflection.sql", "utf8");

test("daily reflection library contains 15 courses, 75 questions and 225 examples", () => {
  assert.equal((examples.match(/"courseTitle":/g) || []).length, 15);
  assert.equal((examples.match(/"questionKey":/g) || []).length, 75);
  const blocks = [...examples.matchAll(/"examples": \[([\s\S]*?)\n\s*\]/g)];
  assert.equal(blocks.length, 75);
  assert.equal(blocks.reduce((count, block) => count + (block[1].match(/^\s*"/gm) || []).length, 0), 225);
});

test("API enforces owner and live-retention filters", () => {
  assert.match(worker, /firebase_uid=eq\.'/);
  assert.match(worker, /expires_at=gt\.'/);
  assert.match(worker, /COUNSELING_ENTITLEMENT_REQUIRED/);
  assert.match(worker, /daily_reflection_entries/);
  assert.match(worker, /DAILY_REFLECTION_ELIGIBILITY_START_AT/);
  assert.match(worker, /purchasedAt >= eligibilityStartMs/);
});

test("three-year retention is immutable, extends existing rows, and keeps hourly cleanup", () => {
  assert.match(sql, /new\.expires_at := new\.created_at \+ interval '3 years'/);
  assert.match(sql, /new\.created_at := old\.created_at/);
  assert.match(sql, /new\.expires_at := old\.expires_at/);
  assert.match(sql, /where expires_at < created_at \+ interval '3 years'/);
  assert.match(sql, /17 \* \* \* \*/);
  assert.match(sql, /expires_at <= now\(\)/);
});
