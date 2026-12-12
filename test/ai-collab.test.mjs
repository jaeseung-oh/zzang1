// Regression tests for the Codex / Claude Code collaboration runtime (scripts/ai-collab).
// Every scenario runs in a throwaway git repository with fake agent CLIs: no network, no real AI calls.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(REPO, "scripts/ai-collab/collab.mjs");
const cleanups = [];
test.after(() => {
  for (const fn of cleanups) fn();
});

function sh(cmd, args, cwd, env = {}) {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
}
function makeRepo() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "ai-collab-test-"));
  cleanups.push(() => fs.rmSync(base, { recursive: true, force: true }));
  const origin = path.join(base, "origin.git");
  const work = path.join(base, "work");
  const other = path.join(base, "other");
  const gitEnv = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" };
  sh("git", ["init", "-q", "--bare", "-b", "main", origin], base);
  sh("git", ["clone", "-q", origin, work], base);
  fs.mkdirSync(path.join(work, "docs"));
  fs.writeFileSync(path.join(work, "docs/HANDOFF.md"), "# 작업 인수인계\n\n---\n\n## 테스트 작업 (2026-12-06, Codex)\n\n- 미완료: 결제 화면 문구\n\n---\n");
  fs.writeFileSync(path.join(work, "app.txt"), "v1\n");
  fs.writeFileSync(path.join(work, ".gitignore"), ".ai-collab/\n");
  sh("git", ["add", "-A"], work);
  sh("git", ["commit", "-qm", "init"], work, gitEnv);
  sh("git", ["push", "-q", "origin", "main"], work);
  sh("git", ["clone", "-q", origin, other], base);
  return { base, origin, work, other, gitEnv };
}
function liveProcess() {
  const p = spawn("sleep", ["300"], { stdio: "ignore" });
  cleanups.push(() => p.kill());
  return p.pid;
}
function deadPid() {
  const r = spawnSync("sh", ["-c", "echo $$"], { encoding: "utf8" });
  return Number(r.stdout.trim());
}
function hook(cwd, ai, event, input, env = {}) {
  const r = spawnSync(process.execPath, [SCRIPT, "hook", ai, event], { cwd, input: JSON.stringify(input), encoding: "utf8", env: { ...process.env, AI_COLLAB_DEPTH: "", AI_COLLAB_PARENT_SESSION: "", AI_COLLAB_MODE: "", ...env } });
  let context = "";
  try {
    context = JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  } catch {}
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, context };
}
function cli(cwd, args, env = {}) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: "utf8", env: { ...process.env, AI_COLLAB_DEPTH: "", AI_COLLAB_PARENT_SESSION: "", AI_COLLAB_MODE: "", ...env } });
}
const lockOf = (work) => JSON.parse(fs.readFileSync(path.join(work, ".ai-collab/lock.json"), "utf8"));
const edit = (file) => ({ tool_name: "Edit", tool_input: { file_path: file } });
const bash = (command) => ({ tool_name: "Bash", tool_input: { command } });

test("dangerous commands are blocked; quoted text and ordinary commands are not", () => {
  const { work } = makeRepo();
  const denied = [
    "git reset --hard HEAD~1",
    "git push --force origin main",
    "git push -f origin main",
    "git push --force-with-lease",
    "git clean -fdx",
    "git checkout -- .",
    "git stash drop",
    "rm -rf .",
    "rm -rf ~",
    "bash -c 'git reset --hard'",
    "cat ~/.config/resetedu/cloudflare/deploy.json",
    "head ~/.codex/auth.json",
    "codex exec --dangerously-bypass-approvals-and-sandbox hi",
    "firebase firestore:delete payments --recursive",
    "node scripts/ai-collab/collab.mjs lock takeover --yes",
  ];
  for (const command of denied) {
    const r = hook(work, "claude", "PreToolUse", { session_id: "s1", ...bash(command) });
    assert.equal(r.code, 2, `should block: ${command}`);
    assert.match(r.stderr, /ai-collab|사용자가 직접/);
  }
  const allowed = ['echo "never run git reset --hard"', "grep -n 'git push --force' AGENTS.md", "git push origin main", "rm -rf out/cache", "ls 2>/dev/null | head", "npm test"];
  for (const command of allowed) assert.equal(hook(work, "claude", "PreToolUse", { session_id: "s1", ...bash(command) }).code, 0, `should allow: ${command}`);
});

test("credential files cannot be read by any command or file tool; metadata checks stay possible", () => {
  const { work } = makeRepo();
  const home = process.env.HOME;
  const cf = "~/.config/resetedu/cloudflare";
  const deniedCmds = [
    `python3 -c "print(open('/home/u/.config/resetedu/cloudflare/deploy.json').read())"`,
    `node -e "console.log(require('fs').readFileSync(process.env.HOME+'/.config/resetedu/cloudflare/deploy.json','utf8'))"`,
    `jq . ${cf}/deploy.json`,
    `grep -r token ${cf}`,
    `base64 < ${cf}/deploy.json`,
    `cp ${cf}/deploy.json /tmp/x`,
    `sed -n 1p "$HOME/.config/resetedu/cloudflare/deploy.json"`,
    "awk 1 ~/.codex/auth.json",
    `ls ${cf} && cat ${cf}/deploy.json`,
  ];
  for (const command of deniedCmds) {
    const r = hook(work, "claude", "PreToolUse", { session_id: "s1", ...bash(command) });
    assert.equal(r.code, 2, `should block: ${command}`);
    assert.match(r.stderr, /인증정보/);
  }
  const deniedTools = [
    { tool_name: "Read", tool_input: { file_path: `${home}/.config/resetedu/cloudflare/deploy.json` } },
    { tool_name: "Read", tool_input: { file_path: "~/.codex/auth.json" } },
    { tool_name: "Grep", tool_input: { pattern: "token", path: `${home}/.config` } },
    { tool_name: "Grep", tool_input: { pattern: "token", path: home } },
    { tool_name: "Write", tool_input: { file_path: `${home}/.config/resetedu/cloudflare/deploy.json`, content: "{}" } },
  ];
  for (const input of deniedTools) assert.equal(hook(work, "claude", "PreToolUse", { session_id: "s1", ...input }).code, 2, JSON.stringify(input));
  const allowedCmds = [`ls -l ${cf}`, `stat -c %a ${cf}/deploy.json`, `chmod 600 ${cf}/deploy.json`, `test -f ${cf}/deploy.json`, "python3 scripts/cloudflare-deploy.py --help"];
  for (const command of allowedCmds) assert.equal(hook(work, "claude", "PreToolUse", { session_id: "s1", ...bash(command) }).code, 0, `should allow: ${command}`);
  const allowedTools = [
    { tool_name: "Read", tool_input: { file_path: path.join(work, "README.md") } },
    { tool_name: "Grep", tool_input: { pattern: "token", path: work } },
  ];
  for (const input of allowedTools) assert.equal(hook(work, "claude", "PreToolUse", { session_id: "s1", ...input }).code, 0, JSON.stringify(input));
  const claude = JSON.parse(fs.readFileSync(path.join(REPO, ".claude/settings.json"), "utf8"));
  assert.match(claude.hooks.PreToolUse[0].matcher, /Read/);
  assert.match(claude.hooks.PreToolUse[0].matcher, /Grep/);
  assert.ok(claude.permissions.deny.some((r) => r.includes("resetedu/cloudflare")));
});

test("two live sessions cannot edit the same checkout; reading stays possible", () => {
  const { work } = makeRepo();
  const claudePid = liveProcess();
  const codexPid = liveProcess();
  assert.equal(hook(work, "claude", "PreToolUse", { session_id: "claude-A", ...edit(`${work}/app.txt`) }, { COLLAB_AGENT_PID: String(claudePid) }).code, 0);
  assert.equal(lockOf(work).session, "claude-A");
  const blocked = hook(work, "codex", "PreToolUse", { session_id: "codex-B", tool_name: "apply_patch", tool_input: {} }, { COLLAB_AGENT_PID: String(codexPid) });
  assert.equal(blocked.code, 2);
  assert.match(blocked.stderr, /소스 수정 차단/);
  assert.match(blocked.stderr, /스스로 takeover하지 마세요/);
  assert.equal(hook(work, "codex", "PreToolUse", { session_id: "codex-B", ...bash("git commit -am x") }, { COLLAB_AGENT_PID: String(codexPid) }).code, 2);
  assert.equal(hook(work, "codex", "PreToolUse", { session_id: "codex-B", ...bash("git log --oneline -5") }, { COLLAB_AGENT_PID: String(codexPid) }).code, 0);
  const prompt = hook(work, "codex", "UserPromptSubmit", { session_id: "codex-B", prompt: "상태 알려줘" }, { COLLAB_AGENT_PID: String(codexPid) });
  assert.match(prompt.context, /읽기·분석만/);
  assert.equal(lockOf(work).session, "claude-A");
});

test("an owner in another PID namespace (Codex sandbox) is judged by its heartbeat, not reported dead", () => {
  const { work } = makeRepo();
  const pid = String(liveProcess());
  hook(work, "claude", "PreToolUse", { session_id: "claude-A", ...edit("x") }, { COLLAB_AGENT_PID: pid, COLLAB_PID_NS: "pid:[1]" });
  const view = (extra = {}) => JSON.parse(cli(work, ["lock", "status"], { COLLAB_PID_NS: "pid:[2]", ...extra }).stdout).status;
  assert.equal(view(), "active");
  assert.equal(view({ COLLAB_NOW_MS: String(Date.now() + 16 * 60 * 1000) }), "idle");
  assert.equal(hook(work, "codex", "PreToolUse", { session_id: "codex-B", ...edit("x") }, { COLLAB_AGENT_PID: String(liveProcess()), COLLAB_PID_NS: "pid:[2]" }).code, 2);
});

test("an idle owner hands over automatically when the other AI starts editing", () => {
  const { work } = makeRepo();
  const claudePid = liveProcess();
  hook(work, "claude", "PreToolUse", { session_id: "claude-A", ...edit("x") }, { COLLAB_AGENT_PID: String(claudePid) });
  const later = String(Date.now() + 16 * 60 * 1000);
  const r = hook(work, "codex", "PreToolUse", { session_id: "codex-B", ...edit("x") }, { COLLAB_AGENT_PID: String(liveProcess()), COLLAB_NOW_MS: later });
  assert.equal(r.code, 0);
  assert.match(r.context, /인계받았습니다/);
  const lock = lockOf(work);
  assert.equal(lock.session, "codex-B");
  assert.equal(lock.previous.status, "idle");
});

test("a session that died mid-work is reported, its uncommitted work kept, and ownership resumes safely", () => {
  const { work } = makeRepo();
  const pid = deadPid();
  // Claude started, received a request, edited, then the process vanished (usage limit, crash).
  hook(work, "claude", "SessionStart", { session_id: "claude-A" }, { COLLAB_AGENT_PID: String(process.pid) });
  fs.writeFileSync(path.join(work, ".ai-collab/lock.json"), JSON.stringify({ ai: "claude", session: "claude-A", pid, pidStart: "1", pidNs: fs.readlinkSync("/proc/self/ns/pid"), acquiredAt: new Date().toISOString(), heartbeatAt: new Date().toISOString() }));
  hook(work, "claude", "UserPromptSubmit", { session_id: "claude-A", prompt: "결제 화면 문구 수정" }, { COLLAB_AGENT_PID: String(process.pid) });
  fs.writeFileSync(path.join(work, "app.txt"), "v2 in progress\n");
  const start = hook(work, "codex", "SessionStart", { session_id: "codex-B", source: "startup" }, { COLLAB_AGENT_PID: String(liveProcess()) });
  assert.match(start.context, /작업 도중 비정상 종료/);
  assert.match(start.context, /미커밋 변경 1개: app\.txt/);
  assert.match(start.context, /결제 화면 문구 수정/);
  assert.match(start.context, /HANDOFF\.md 최신 항목[\s\S]*테스트 작업/);
  const codexPid = String(liveProcess());
  const first = hook(work, "codex", "PreToolUse", { session_id: "codex-B", ...edit("app.txt") }, { COLLAB_AGENT_PID: codexPid });
  assert.equal(first.code, 2, "the first write after a takeover with leftover changes stops for a look");
  assert.match(first.stderr, /인계 전 확인 필요[\s\S]*app\.txt[\s\S]*git diff/);
  const take = hook(work, "codex", "PreToolUse", { session_id: "codex-B", ...edit("app.txt") }, { COLLAB_AGENT_PID: codexPid });
  assert.equal(take.code, 0);
  assert.match(take.context, /지우거나 덮어쓰지 말고/);
  assert.equal(fs.readFileSync(path.join(work, "app.txt"), "utf8"), "v2 in progress\n");
  assert.equal(lockOf(work).previous.status, "abandoned");
});

test("a session that ended after a finished turn is not reported as a crash", () => {
  const { work } = makeRepo();
  fs.mkdirSync(path.join(work, ".ai-collab"), { recursive: true });
  fs.writeFileSync(path.join(work, ".ai-collab/lock.json"), JSON.stringify({ ai: "codex", session: "codex-A", pid: deadPid(), pidStart: "1", pidNs: fs.readlinkSync("/proc/self/ns/pid"), acquiredAt: new Date().toISOString(), heartbeatAt: new Date().toISOString() }));
  hook(work, "codex", "Stop", { session_id: "codex-A" }, { COLLAB_AGENT_PID: String(process.pid) });
  const start = hook(work, "claude", "SessionStart", { session_id: "claude-B" }, { COLLAB_AGENT_PID: String(liveProcess()) });
  assert.match(start.context, /턴을 마친 뒤 종료됨/);
  assert.doesNotMatch(start.context, /비정상 종료/);
});

test("Claude SessionEnd releases ownership so the next AI starts without a prompt", () => {
  const { work } = makeRepo();
  const pid = String(liveProcess());
  hook(work, "claude", "PreToolUse", { session_id: "claude-A", ...edit("x") }, { COLLAB_AGENT_PID: pid });
  hook(work, "claude", "SessionEnd", { session_id: "claude-A", reason: "exit" }, { COLLAB_AGENT_PID: pid });
  assert.equal(lockOf(work).released, true);
  assert.equal(hook(work, "codex", "PreToolUse", { session_id: "codex-B", ...edit("x") }, { COLLAB_AGENT_PID: String(liveProcess()) }).code, 0);
});

test("a delegated child works under its parent's ownership but may not push, deploy or delegate again", () => {
  const { work } = makeRepo();
  hook(work, "claude", "PreToolUse", { session_id: "claude-A", ...edit("x") }, { COLLAB_AGENT_PID: String(liveProcess()) });
  const child = { AI_COLLAB_DEPTH: "1", AI_COLLAB_PARENT_SESSION: "claude-A", AI_COLLAB_MODE: "implement", COLLAB_AGENT_PID: String(liveProcess()) };
  assert.equal(hook(work, "codex", "PreToolUse", { session_id: "codex-child", tool_name: "apply_patch", tool_input: {} }, child).code, 0);
  for (const command of ["git push origin main", "npm run cf:deploy:pages -- --release-dir /x --rollback-id y", "npx wrangler deploy", "node scripts/ai-collab/collab.mjs delegate --to claude --mode analyze hi"]) {
    assert.equal(hook(work, "codex", "PreToolUse", { session_id: "codex-child", ...bash(command) }, child).code, 2, command);
  }
  const ro = hook(work, "codex", "PreToolUse", { session_id: "codex-child", ...edit("x") }, { ...child, AI_COLLAB_MODE: "readonly" });
  assert.equal(ro.code, 2);
  const again = cli(work, ["delegate", "--to", "claude", "--mode", "analyze", "--from", "codex", "x"], { AI_COLLAB_DEPTH: "1" });
  assert.equal(again.status, 3);
  assert.match(again.stdout, /위임 깊이 한도/);
});

test("requests are stored redacted and only in the gitignored local state", () => {
  const { work } = makeRepo();
  hook(work, "codex", "UserPromptSubmit", { session_id: "c1", prompt: "홍길동 hong@example.com 010-1234-5678 토큰 ghp_abcdefghijklmnopqrstuvwxyz123456 password=hunter2 결제 확인" }, { COLLAB_AGENT_PID: String(process.pid) });
  const stored = fs.readFileSync(path.join(work, ".ai-collab/state.json"), "utf8") + fs.readFileSync(path.join(work, ".ai-collab/checkpoints.jsonl"), "utf8");
  for (const raw of ["hong@example.com", "010-1234-5678", "ghp_abcdefghijklmnopqrstuvwxyz123456", "hunter2"]) assert.ok(!stored.includes(raw), raw);
  assert.match(stored, /\[email\]/);
  const statePath = path.join(work, ".ai-collab/state.json");
  const original = JSON.parse(fs.readFileSync(statePath, "utf8")).lastRequest;
  hook(work, "claude", "UserPromptSubmit", { session_id: "child", prompt: "Read-only delegated task" }, {
    AI_COLLAB_DEPTH: "1", AI_COLLAB_PARENT_SESSION: "c1", AI_COLLAB_MODE: "readonly",
  });
  assert.deepEqual(JSON.parse(fs.readFileSync(statePath, "utf8")).lastRequest, original);
  assert.equal(sh("git", ["status", "--porcelain"], work), "");
});

test("session start fast-forwards only when nothing local can be lost", () => {
  const { work, other, gitEnv } = makeRepo();
  fs.writeFileSync(path.join(other, "remote.txt"), "r1\n");
  sh("git", ["add", "-A"], other);
  sh("git", ["commit", "-qm", "remote change"], other, gitEnv);
  sh("git", ["push", "-q", "origin", "main"], other);
  fs.writeFileSync(path.join(work, "app.txt"), "local edit\n");
  const r = hook(work, "claude", "SessionStart", { session_id: "s" }, { COLLAB_AGENT_PID: String(process.pid) });
  assert.match(r.context, /fast-forward로 반영/);
  assert.ok(fs.existsSync(path.join(work, "remote.txt")));
  assert.equal(fs.readFileSync(path.join(work, "app.txt"), "utf8"), "local edit\n");

  // Remote touches a file with local uncommitted edits: keep both, report.
  fs.writeFileSync(path.join(other, "app.txt"), "remote v2\n");
  sh("git", ["commit", "-qam", "remote app"], other, gitEnv);
  sh("git", ["push", "-q", "origin", "main"], other);
  const blocked = cli(work, ["sync"], { COLLAB_NOW_MS: String(Date.now() + 10 * 60 * 1000) });
  assert.match(blocked.stdout, /"action": "blocked"/);
  assert.equal(fs.readFileSync(path.join(work, "app.txt"), "utf8"), "local edit\n");

  // Diverged history: never merged automatically.
  sh("git", ["commit", "-qam", "local commit"], work, gitEnv);
  const diverged = cli(work, ["sync"], { COLLAB_NOW_MS: String(Date.now() + 20 * 60 * 1000) });
  assert.match(diverged.stdout, /"action": "diverged"/);
});

test("delegation runs the other CLI with limits, classifies failures and refuses past its budget", () => {
  const { work, base } = makeRepo();
  const fake = path.join(base, "fake-agent.mjs");
  fs.writeFileSync(
    fake,
    `import fs from "node:fs";
const args = process.argv.slice(2);
const prompt = fs.readFileSync(0, "utf8");
fs.appendFileSync(${JSON.stringify(path.join(base, "calls.log"))}, JSON.stringify({ args, depth: process.env.AI_COLLAB_DEPTH, parent: process.env.AI_COLLAB_PARENT_SESSION, mode: process.env.AI_COLLAB_MODE }) + "\\n");
const behaviour = process.env.FAKE_BEHAVIOUR || "ok";
if (behaviour === "sleep") setTimeout(() => {}, 60000);
else if (behaviour === "limit") { console.error("Error: You've hit your usage limit. Try again later."); process.exit(1); }
else if (behaviour === "overloaded") { console.error("503 Service Unavailable: overloaded"); process.exit(1); }
else {
  const out = args.indexOf("-o");
  const text = "분석 결과: " + (prompt.includes("AGENTS.md") ? "규칙 전달됨" : "규칙 누락");
  if (out >= 0) fs.writeFileSync(args[out + 1], text); else process.stdout.write(text);
}
`,
  );
  const bin = path.join(base, "fake-agent");
  fs.writeFileSync(bin, `#!/bin/sh\nexec ${process.execPath} ${fake} "$@"\n`, { mode: 0o755 });
  const env = { COLLAB_CODEX_BIN: bin, COLLAB_CLAUDE_BIN: bin, COLLAB_RETRY_DELAY_SECONDS: "0", AI_COLLAB_SESSION: "claude-A" };

  const ok = cli(work, ["delegate", "--from", "claude", "--to", "codex", "--mode", "analyze", "빌드 실패 원인 분석"], env);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /분석 결과: 규칙 전달됨/);
  const calls = fs.readFileSync(path.join(base, "calls.log"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(calls[0].args.slice(0, 3), ["exec", "-s", "read-only"]);
  assert.equal(calls[0].depth, "1");
  assert.equal(calls[0].mode, "readonly");

  const limit = cli(work, ["delegate", "--from", "codex", "--to", "claude", "--mode", "review", "검토"], { ...env, FAKE_BEHAVIOUR: "limit" });
  assert.equal(limit.status, 4);
  assert.match(limit.stdout, /usage_limit/);
  assert.match(limit.stdout, /시도 1회/);
  const claudeCall = fs.readFileSync(path.join(base, "calls.log"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).pop();
  assert.ok(claudeCall.args.includes("--max-turns"));
  assert.ok(claudeCall.args.includes("Bash(git push:*)"));
  assert.ok(claudeCall.args.includes("Edit"), "read-only Claude delegations cannot edit");

  const overloaded = cli(work, ["delegate", "--from", "claude", "--to", "codex", "--mode", "analyze", "x"], { ...env, FAKE_BEHAVIOUR: "overloaded" });
  assert.match(overloaded.stdout, /service/);
  assert.match(overloaded.stdout, /시도 2회/, "one retry for transient service errors");

  const slow = cli(work, ["delegate", "--from", "claude", "--to", "codex", "--mode", "analyze", "--timeout", "1", "x"], { ...env, FAKE_BEHAVIOUR: "sleep" });
  assert.match(slow.stdout, /timeout/);

  assert.equal(cli(work, ["delegate", "--from", "claude", "--to", "codex", "--mode", "review", "x"], env).status, 0);
  const over = cli(work, ["delegate", "--from", "claude", "--to", "codex", "--mode", "analyze", "x"], env);
  assert.equal(over.status, 3);
  assert.match(over.stdout, /위임 한도/);
  const records = fs.readFileSync(path.join(work, ".ai-collab/delegations.jsonl"), "utf8").trim().split("\n");
  assert.equal(records.length, 5);
  assert.equal(sh("git", ["status", "--porcelain"], work), "", "delegation records stay out of git");
});

test("implement delegation takes ownership for the caller and the child edits under it", () => {
  const { work, base } = makeRepo();
  const bin = path.join(base, "fake-impl");
  fs.writeFileSync(bin, `#!/bin/sh\ncat >/dev/null\necho "변경 완료" >> app.txt\necho done\n`, { mode: 0o755 });
  const r = cli(work, ["delegate", "--from", "claude", "--to", "codex", "--mode", "implement", "app.txt 수정"], { COLLAB_CODEX_BIN: bin, AI_COLLAB_SESSION: "claude-A", COLLAB_AGENT_PID: String(liveProcess()) });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /미커밋 변경 1개: app\.txt/);
  assert.match(r.stdout, /git diff로 검토/);
  assert.equal(lockOf(work).session, "claude-A");
  const blocked = cli(work, ["delegate", "--from", "codex", "--to", "claude", "--mode", "implement", "x"], { COLLAB_CLAUDE_BIN: bin, AI_COLLAB_SESSION: "codex-B", COLLAB_AGENT_PID: String(liveProcess()) });
  assert.equal(blocked.status, 3, "another live session owns the checkout");
  assert.match(blocked.stdout, /소스 수정 차단/);
});

test("repeated build or test failures and environment errors suggest the other AI", () => {
  const { work } = makeRepo();
  const fail = { session_id: "c1", tool_name: "Bash", tool_input: { command: "npm test" }, error: "Exit code 1\n3 failing" };
  const env = { COLLAB_AGENT_PID: String(process.pid) };
  assert.equal(hook(work, "claude", "PostToolUseFailure", fail, env).context, "");
  assert.equal(hook(work, "claude", "PostToolUseFailure", fail, env).context, "");
  assert.match(hook(work, "claude", "PostToolUseFailure", fail, env).context, /3회 연속 실패[\s\S]*delegate --to codex --mode analyze/);
  hook(work, "claude", "PostToolUse", { session_id: "c1", tool_name: "Bash", tool_input: { command: "npm test" }, tool_response: { exit_code: 0 } }, env);
  assert.equal(hook(work, "claude", "PostToolUseFailure", fail, env).context, "", "success resets the counter");
  const sandbox = hook(work, "codex", "PostToolUse", { session_id: "x1", tool_name: "Bash", tool_input: { command: "ls" }, tool_response: "exit_code: 1\nbwrap: Unexpected capabilities but not setuid" }, env);
  assert.match(sandbox.context, /실행환경 오류[\s\S]*delegate --to claude/);
});

test("a broken or empty hook input never breaks the agent session", () => {
  const { work } = makeRepo();
  const r = spawnSync(process.execPath, [SCRIPT, "hook", "claude", "PreToolUse"], { cwd: work, input: "{not json", encoding: "utf8" });
  assert.equal(r.status, 0);
  const s = spawnSync(process.execPath, [SCRIPT, "hook", "codex", "Stop"], { cwd: work, input: "", encoding: "utf8" });
  assert.equal(s.status, 0);
});

test("both agents load the same rules and the same hooks", () => {
  const claude = JSON.parse(fs.readFileSync(path.join(REPO, ".claude/settings.json"), "utf8"));
  for (const event of ["SessionStart", "UserPromptSubmit", "PreToolUse", "PostToolUse", "Stop", "SessionEnd"]) {
    const commands = JSON.stringify(claude.hooks[event]);
    assert.match(commands, /scripts\/ai-collab\/collab\.mjs\\" hook claude /, event);
  }
  assert.match(claude.hooks.PreToolUse[0].matcher, /Bash/);
  assert.match(claude.hooks.PreToolUse[0].matcher, /Edit/);
  const codex = JSON.parse(fs.readFileSync(path.join(REPO, ".codex/hooks.json"), "utf8"));
  for (const event of ["SessionStart", "UserPromptSubmit", "PreToolUse", "PostToolUse", "Stop"]) assert.match(JSON.stringify(codex.hooks[event]), /collab\.mjs\\" hook codex /, event);
  assert.match(fs.readFileSync(path.join(REPO, "CLAUDE.md"), "utf8"), /^@AGENTS\.md/m);
  const agents = fs.readFileSync(path.join(REPO, "AGENTS.md"), "utf8");
  for (const needle of ["scripts/ai-collab/collab.mjs status", "delegate --to", "checkpoint", "lock takeover", "worktree add"]) assert.ok(agents.includes(needle), needle);
  assert.match(fs.readFileSync(path.join(REPO, ".gitignore"), "utf8"), /^\.ai-collab\/$/m);
});
