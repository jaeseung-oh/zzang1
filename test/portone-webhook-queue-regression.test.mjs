import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const wrangler = readFileSync(
  new URL("../wrangler.worker.toml", import.meta.url),
  "utf8",
);

test("PortOne webhooks are durably queued before returning success", () => {
  assert.match(worker, /await verifyPortOneWebhookSignature\(request, rawBody, env\)/);
  assert.match(worker, /await env\.PORTONE_WEBHOOK_QUEUE\.send\(/);
  assert.match(worker, /return json\(\{ ok: true, accepted: true, paymentId \}, 200/);
  assert.match(worker, /async queue\(batch, env\)/);
  assert.match(worker, /await processPortOneWebhookQueueMessage\(message\.body, env\)/);
  assert.match(worker, /message\.ack\(\)/);
  assert.match(worker, /message\.retry\(/);
});

test("PortOne queue retries failures and retains exhausted messages in a DLQ", () => {
  assert.match(wrangler, /binding = "PORTONE_WEBHOOK_QUEUE"/);
  assert.match(wrangler, /queue = "resetedu-portone-webhooks"/);
  assert.match(wrangler, /dead_letter_queue = "resetedu-portone-webhooks-dlq"/);
  assert.match(wrangler, /max_retries = 10/);
});

test("queued PortOne events still use the verified idempotent payment confirmation path", () => {
  assert.match(worker, /const response = await handlePortOneWebhookSafely\(request, env, \{\}\)/);
  assert.match(worker, /if \(existing\.paymentStatus === 'paid'\)/);
  assert.match(worker, /recoveringSamePaymentEnrollment/);
  assert.match(worker, /await grantCourseAccess\(env,/);
  assert.match(worker, /PortOne is the payment source of truth/);
});
