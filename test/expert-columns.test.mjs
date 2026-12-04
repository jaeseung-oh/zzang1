import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const initialSource = readFileSync(new URL("../lib/columns/initial.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(initialSource, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { initialColumn } = await import("data:text/javascript," + encodeURIComponent(compiled));

test("column publication enforces state and management permissions", async () => {
  const source = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  const rows = new Map();
  let builds = 0;
  const context = {
    URL, Date, Intl, Response, console, initialColumn,
    json: (payload, status, headers) => Response.json(payload, { status, headers }),
    requireFirebaseAdmin: async (request) => {
      const role = request.headers.get("Authorization");
      if (!role || role === "user" || (role === "viewer" && request.method !== "GET")) {
        throw Object.assign(new Error("Denied"), { status: role ? 403 : 401 });
      }
    },
    fetch: async () => { builds++; return { ok: true }; },
    supabaseLedgerRequest: async (_env, path, options) => {
      const slug = path.match(/slug=eq\.([a-z0-9-]+)/)?.[1];
      if (!options) return slug ? [rows.get(slug)].filter(Boolean) : [...rows.values()];
      rows.set(options.body.slug, options.body);
      return [options.body];
    },
  };
  const columnHandlers = source.slice(source.indexOf("function columnResponse("), source.indexOf("async function handlePublicReviews("));
  vm.runInNewContext(columnHandlers + "\nglobalThis.handle = handleColumns;", context);
  const env = {
    COLUMN_SUPABASE_URL: "https://example.invalid",
    COLUMN_SUPABASE_SERVICE_ROLE_KEY: "fixture",
    COLUMN_DEPLOY_HOOK: "https://preview.invalid",
  };
  async function run(method, auth, body, slug) {
    const request = new Request("https://local.invalid/api/columns" + (slug ? "?slug=" + slug : ""), {
      method,
      headers: auth ? { Authorization: auth } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const response = await context.handle(request, env, {}, Boolean(auth) || method !== "GET");
    return { status: response.status, ...await response.json() };
  }
  assert.equal((await run("POST", "user", {})).status, 403);
  assert.equal((await run("POST", "viewer", {})).status, 403);
  const draft = { ...initialColumn, slug: "new-preview-column", status: "draft" };
  const created = await run("POST", "admin", draft);
  assert.equal(created.status, 200);
  assert.equal(builds, 0);
  assert.deepEqual((await run("GET", null, null, draft.slug)).columns, []);
  assert.equal((await run("PATCH", "admin", { ...created.column, updatedAt: "stale", status: "published" })).status, 409);
  const published = await run("PATCH", "admin", { ...created.column, status: "published" });
  assert.equal(published.status, 200);
  assert.equal(builds, 1);
  assert.equal((await run("GET", null, null, draft.slug)).columns.length, 1);
  assert.equal((await run("PATCH", "admin", { ...published.column, status: "private" })).status, 200);
  assert.equal(builds, 2);
  assert.deepEqual((await run("GET", null, null, draft.slug)).columns, []);
});
