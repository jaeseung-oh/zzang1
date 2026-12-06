import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import * as attributionModel from "../lib/marketing/attribution-model.js";

const source = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

function loadWorker(overrides) {
  const context = { ...attributionModel, PRISON_CATEGORY: "prison-education", URL, Headers, Response, console, ...overrides };
  runInNewContext(source.replace(/^import .*;$/gm, "").replace("export default {", "const worker = {").replace(/^export \{[^\n]*\};$/gm, ""), context);
  Object.assign(context, overrides);
  return context;
}

test("Firestore writes mask only the supplied fields and can require a missing document", async () => {
  const requests = [];
  const context = loadWorker({
    getGoogleAccessToken: async () => "test-token",
    fetch: async (url, init) => {
      requests.push({ url: new URL(url), body: JSON.parse(init.body) });
      return { ok: true, json: async () => ({}) };
    }
  });

  const path = "projects/test/databases/(default)/documents/users/member";
  await context.firestorePatch({}, path, { hasPayment: true, lastPaymentAmount: 10000 });
  await context.firestorePatchIfUnchanged({}, path, { uid: "member" }, null);

  assert.deepEqual(requests[0].url.searchParams.getAll("updateMask.fieldPaths"), ["hasPayment", "lastPaymentAmount"]);
  assert.deepEqual(Object.keys(requests[0].body.fields), ["hasPayment", "lastPaymentAmount"]);
  assert.equal(requests[1].url.searchParams.get("currentDocument.exists"), "false");
});

test("a Supabase failure queues the saved payment ID for retry", async () => {
  const queued = [];
  const context = loadWorker({
    syncStoredPaymentToLedger: async () => { throw new Error("temporary outage"); },
    console: { error() {} }
  });
  await context.syncPaymentLedgerOrQueue({
    PORTONE_WEBHOOK_QUEUE: { send: async (message) => queued.push({ ...message }) }
  }, "stored-payment");
  assert.deepEqual(queued, [{ kind: "payment-ledger", paymentId: "stored-payment" }]);
});

test("a paid order survives display name changes and uses its stored price", async () => {
  const order = { uid: "member", courseId: "course", categoryId: "category", productId: "plan", requestedAmount: 10000, orderName: "Original name", paymentStatus: "pending" };
  const approved = {
    status: "PAID", currency: "KRW", amount: { total: 10000 }, orderName: "Checkout name",
    customData: { uid: "member", courseId: "course", categoryId: "category", productId: "plan" }
  };
  const writes = [];
  const context = loadWorker({
    getPendingPaymentRecord: async () => order,
    getApplicationProductForPayment: () => ({ ...order, canonicalCourseId: "course", amount: 22000, courseTitle: "New name", totalLessons: 5 }),
    getCourseProduct: () => ({ durationDays: 90, totalLessons: 5 }),
    firestoreGet: async (_env, path) => {
      if (path.includes("/payments/")) return { fields: context.toFirestoreFields(order), updateTime: "test" };
      throw Object.assign(new Error("missing"), { status: 404 });
    },
    firestoreGetDataOrNull: async () => null,
    getPortOnePayment: async () => approved,
    checkActiveEnrollmentDuplicate: async () => ({ blocked: false }),
    savePaymentLog: async () => {},
    saveRecentPaymentEntitlement: async () => {},
    grantCourseAccess: async (_env, enrollment) => writes.push(enrollment),
    grantMissingIncludedCourseAccess: async () => {},
    firestorePatch: async (_env, _path, data) => writes.push(data),
    firestorePatchIfUnchanged: async (_env, _path, data) => writes.push(data),
    syncPaymentLedgerOrQueue: async () => {}
  });
  const response = await context.handlePortOnePaymentConfirm({ paymentId: "order", amount: 22000 }, { uid: "member" }, {}, {});
  assert.equal(response.status, 200, await response.clone().text());
  assert.equal((await response.json()).totalAmount, 10000);
  assert.deepEqual(writes.slice(0, 3).map((row) => row.amount), [10000, 10000, 10000]);

  approved.customData.productId = "";
  writes.length = 0;
  const missingIdentity = await context.handlePortOnePaymentConfirm({ paymentId: "order" }, { uid: "member" }, {}, {});
  assert.equal(missingIdentity.status, 400);
  assert.deepEqual(writes, []);

  approved.customData.productId = "plan";
  approved.amount.total = 22000;
  writes.length = 0;
  const mismatch = await context.handlePortOnePaymentConfirm({ paymentId: "order", amount: 22000 }, { uid: "member" }, {}, {});
  assert.equal(mismatch.status, 400);
  assert.deepEqual(writes, []);
});
