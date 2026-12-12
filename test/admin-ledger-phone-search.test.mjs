import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const view = readFileSync(new URL("../app/admin/_components/supabase-ledger-admin-view.tsx", import.meta.url), "utf8");
const source = worker.match(/function getLedgerPhoneSearchPatterns\(term\) \{[\s\S]*?\n\}/)?.[0];
const getLedgerPhoneSearchPatterns = new Function(source + "; return getLedgerPhoneSearchPatterns;")();

test("phone search matches numbers stored with or without hyphens", () => {
  assert.deepEqual(getLedgerPhoneSearchPatterns("01012345678"), ["01012345678", "010-1234-5678"]);
  assert.deepEqual(getLedgerPhoneSearchPatterns("010-1234-5678"), ["01012345678", "010-1234-5678"]);
  assert.deepEqual(getLedgerPhoneSearchPatterns("12345678"), ["12345678", "1234-5678"]);
  assert.deepEqual(getLedgerPhoneSearchPatterns("5678"), ["5678"]);
  assert.deepEqual(getLedgerPhoneSearchPatterns("123"), []);
  assert.deepEqual(getLedgerPhoneSearchPatterns("홍길동"), []);
  assert.deepEqual(getLedgerPhoneSearchPatterns("user1234@example.com"), []);
});

test("member ledger search includes the phone column and the view shows join date-time", () => {
  const handler = worker.match(/async function handleAdminSupabaseMembers\([\s\S]*?\n\}/)?.[0] || "";
  assert.match(handler, /requireFirebaseAdmin\(request, env\)/);
  assert.match(handler, /phone\.ilike\.\*\$\{safeSearch\}\*/);
  assert.match(handler, /getLedgerPhoneSearchPatterns\(safeSearch\)/);
  assert.match(view, /전화번호, 과정명, 주문번호 검색/);
  assert.match(view, /"가입일시"\]/);
  assert.match(view, /hour: "2-digit", minute: "2-digit"/);
});
