import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const rules = fs.readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");

// Anyone can sign up with an address they do not own; until it is verified it proves nothing.
test("worker grants email-based admin rights only to a verified address", () => {
  const helper = worker.match(/function isWorkerAdminUser\(user, env\) \{[\s\S]*?\n\}/)?.[0] || "";
  assert.match(helper, /user\.emailVerified === true/);
  const requireAdmin = worker.match(/async function requireFirebaseAdmin\(request, env\) \{[\s\S]*?\n\}/)?.[0] || "";
  assert.match(requireAdmin, /const emailAllowed = user\.emailVerified === true && adminEmails\.includes/);
  const prisonAdmin = worker.match(/async function handlePrisonAdmin\([\s\S]*?getAdminEmailsFromEnv/)?.[0] || "";
  assert.match(prisonAdmin, /!user\?\.emailVerified/);
});

test("firestore rules grant email-based admin rights only with email_verified", () => {
  const isAdmin = rules.match(/function isAdmin\(\) \{[\s\S]*?\n    \}/)?.[0] || "";
  assert.match(isAdmin, /request\.auth\.token\.get\("email_verified", false\) == true\s*&& request\.auth\.token\.get\("email", ""\) in \[/);
  assert.doesNotMatch(isAdmin, /\|\| request\.auth\.token\.email in \[/);
});

test("admin API key is compared in constant time", () => {
  const handler = worker.match(/async function handleAdminPayments\([\s\S]*?ADMIN_FORBIDDEN/)?.[0] || "";
  assert.match(handler, /timingSafeEqual\(String\(providedKey\), String\(env\.ADMIN_API_KEY\)\)/);
  assert.doesNotMatch(handler, /providedKey !== env\.ADMIN_API_KEY/);
});
