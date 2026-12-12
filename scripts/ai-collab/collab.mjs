#!/usr/bin/env node
// Shared runtime for Codex and Claude Code working in the same checkout.
// Hooks of both tools call `collab.mjs hook <ai> <Event>`; people and agents use the other commands.
// Local state lives in <worktree>/.ai-collab/ (gitignored). Nothing here is committed or sent anywhere.
// No dependencies: Node 18+ only.
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = JSON.parse(fs.readFileSync(path.join(SCRIPT_DIR, "config.json"), "utf8"));
const AIS = ["claude", "codex"];
const AI_LABEL = { claude: "Claude Code", codex: "Codex" };
const EDIT_TOOLS = /^(Edit|Write|MultiEdit|NotebookEdit|apply_patch|ApplyPatch|edit|write|write_file)$/;

// ---------------------------------------------------------------- basics

function nowIso() {
  return new Date(Number(process.env.COLLAB_NOW_MS) || Date.now()).toISOString();
}
function nowMs() {
  return Number(process.env.COLLAB_NOW_MS) || Date.now();
}

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", timeout: opts.timeout || 15000, cwd: opts.cwd || ROOT, env: opts.env || process.env, input: opts.input });
  return { ok: r.status === 0, status: r.status, raw: r.stdout || "", out: (r.stdout || "").trim(), err: (r.stderr || "").trim() || (r.error ? String(r.error.message) : "") };
}
const git = (args, opts) => run("git", args, opts);

const ROOT = process.env.COLLAB_ROOT || run("git", ["rev-parse", "--show-toplevel"], { cwd: process.cwd() }).out || process.cwd();
const STATE_DIR = process.env.COLLAB_STATE_DIR || path.join(ROOT, ".ai-collab");
const P = {
  lock: path.join(STATE_DIR, "lock.json"),
  state: path.join(STATE_DIR, "state.json"),
  checkpoints: path.join(STATE_DIR, "checkpoints.jsonl"),
  delegations: path.join(STATE_DIR, "delegations.jsonl"),
  failures: path.join(STATE_DIR, "failures.json"),
  mutex: path.join(STATE_DIR, ".mutex"),
  running: path.join(STATE_DIR, "delegation-running.json"),
  ack: path.join(STATE_DIR, "takeover-ack.json"),
};

function ensureDir() {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const ignore = path.join(STATE_DIR, ".gitignore");
  if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, "*\n");
}
function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}
function writeJson(file, value) {
  ensureDir();
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n");
  fs.renameSync(tmp, file);
}
function appendJsonl(file, value, maxLines = CONFIG.maxCheckpointLines) {
  ensureDir();
  fs.appendFileSync(file, JSON.stringify(value) + "\n");
  const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
  if (lines.length > maxLines) fs.writeFileSync(file, lines.slice(-maxLines).join("\n") + "\n");
}
function readJsonl(file) {
  try {
    return fs
      .readFileSync(file, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => {
        try {
          return JSON.parse(l);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

// Serialises read-modify-write of the lock and state between hooks firing at the same time.
function withMutex(fn) {
  ensureDir();
  const deadline = Date.now() + 3000;
  for (;;) {
    try {
      fs.mkdirSync(P.mutex);
      break;
    } catch {
      try {
        if (Date.now() - fs.statSync(P.mutex).mtimeMs > 10000) fs.rmdirSync(P.mutex);
      } catch {}
      if (Date.now() > deadline) break; // never hang a hook; proceed unserialised
      spawnSync("sleep", ["0.05"]);
    }
  }
  try {
    return fn();
  } finally {
    try {
      fs.rmdirSync(P.mutex);
    } catch {}
  }
}

/** Removes personal data and credentials before anything is stored locally. */
export function redact(text) {
  return String(text || "")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/\b01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}\b/g, "[phone]")
    .replace(/\b\d{6}[-\s]?[1-4]\d{6}\b/g, "[id-number]")
    .replace(/\b(sk|pk|rk|ghp|gho|ghs|github_pat|xox[abprs])[-_][A-Za-z0-9_-]{10,}/g, "[secret]")
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}/g, "[jwt]")
    .replace(/\b(?:Bearer|token|api[_-]?key|secret|password)\s*[:=]\s*\S+/gi, (m) => m.split(/[:=]/)[0] + "=[secret]")
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, (m) => (/[a-z]/.test(m) && /[A-Z]/.test(m) && /\d/.test(m) ? "[token]" : m));
}

// ---------------------------------------------------------------- processes

function procInfo(pid) {
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, "utf8");
    const close = stat.lastIndexOf(")");
    const comm = stat.slice(stat.indexOf("(") + 1, close);
    const fields = stat.slice(close + 2).split(" ");
    return { pid: Number(pid), comm, ppid: Number(fields[1]), start: fields[19] };
  } catch {
    return null;
  }
}
function cmdline(pid) {
  try {
    return fs.readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0").filter(Boolean);
  } catch {
    return [];
  }
}
/** The long-lived Claude Code or Codex process this hook belongs to, so liveness can be checked later. */
function findAgentProcess() {
  if (process.env.COLLAB_AGENT_PID) {
    const p = procInfo(process.env.COLLAB_AGENT_PID);
    return p ? { pid: p.pid, start: p.start } : null;
  }
  let pid = process.ppid;
  for (let i = 0; i < 15 && pid > 1; i += 1) {
    const p = procInfo(pid);
    if (!p) break;
    const argv = cmdline(pid);
    const exe = path.basename(argv[0] || "");
    const script = path.basename(argv[1] || "");
    if (/^(claude|codex)$/.test(p.comm) || /^(claude|codex)$/.test(exe) || (/^node/.test(exe) && /^(claude|codex)(\.js|\.mjs)?$/.test(script))) {
      return { pid: p.pid, start: p.start };
    }
    pid = p.ppid;
  }
  return null;
}
function pidNamespace() {
  if (process.env.COLLAB_PID_NS) return process.env.COLLAB_PID_NS;
  try {
    return fs.readlinkSync("/proc/self/ns/pid");
  } catch {
    return null;
  }
}
/** true/false when the process can be checked; null when it cannot (no pid, or another PID namespace such as the Codex sandbox). */
function isAlive(pid, start, ns) {
  if (!pid) return null;
  if (!ns || !pidNamespace() || ns !== pidNamespace()) return null;
  const p = procInfo(pid);
  return Boolean(p && (!start || p.start === String(start)));
}

// ---------------------------------------------------------------- git

function gitSnapshot() {
  const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]).out || "?";
  const head = git(["rev-parse", "--short", "HEAD"]).out || "?";
  const subject = git(["log", "-1", "--format=%s"]).out;
  // Porcelain lines start with a two-letter status that may begin with a space: never trim them.
  const porcelain = git(["status", "--porcelain", "--untracked-files=all"]).raw;
  const dirty = porcelain
    .split("\n")
    .filter((l) => l.length > 3)
    .map((l) => l.slice(3).replace(/^.* -> /, "").replace(/^"(.*)"$/, "$1"))
    .filter((f) => !f.startsWith(".ai-collab/"));
  const upstream = git(["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]).out || null;
  let ahead = null;
  let behind = null;
  if (upstream) {
    const counts = git(["rev-list", "--left-right", "--count", `HEAD...${upstream}`]).out.split(/\s+/);
    ahead = Number(counts[0]);
    behind = Number(counts[1]);
  }
  return { branch, head, subject, dirty, upstream, ahead, behind, worktree: ROOT };
}

/** Fetches, then fast-forwards only when nothing local could be lost. Never merges, rebases, resets or pushes. */
export function safeSync({ fetch = true, allowMerge = true } = {}) {
  const result = { fetched: false, fetchError: null, merged: false, action: "none", detail: "" };
  const state = readJson(P.state, {});
  const recent = state.lastFetchAt && nowMs() - Date.parse(state.lastFetchAt) < CONFIG.fetchMinIntervalSeconds * 1000;
  if (fetch && !recent) {
    const f = git(["fetch", "--quiet", "origin"], { timeout: CONFIG.fetchTimeoutSeconds * 1000 });
    result.fetched = f.ok;
    if (!f.ok) result.fetchError = (f.err || `exit ${f.status}`).split("\n")[0].slice(0, 200);
    else withMutex(() => writeJson(P.state, { ...readJson(P.state, {}), lastFetchAt: nowIso() }));
  }
  const snap = gitSnapshot();
  if (!snap.upstream) {
    result.detail = "업스트림 브랜치 없음";
    return { ...result, snap };
  }
  if (snap.behind > 0 && snap.ahead > 0) {
    result.action = "diverged";
    result.detail = `로컬 ${snap.ahead}개·원격 ${snap.behind}개 커밋이 갈라짐. 자동 병합하지 않음 — 사용자에게 보고`;
  } else if (snap.behind > 0 && allowMerge) {
    const incoming = git(["diff", "--name-only", `HEAD..${snap.upstream}`]).out.split("\n").filter(Boolean);
    const overlap = snap.dirty.filter((f) => incoming.includes(f));
    if (overlap.length) {
      result.action = "blocked";
      result.detail = `원격 변경과 겹치는 미커밋 파일 ${overlap.length}개(${overlap.slice(0, 5).join(", ")}). 자동 동기화하지 않음`;
    } else {
      const m = git(["merge", "--ff-only", "--quiet", snap.upstream], { timeout: 20000 });
      result.merged = m.ok;
      result.action = m.ok ? "fast-forward" : "ff-failed";
      result.detail = m.ok ? `원격 커밋 ${snap.behind}개를 fast-forward로 반영` : `fast-forward 실패: ${(m.err || "").split("\n")[0].slice(0, 160)}`;
    }
  } else if (snap.behind > 0) {
    result.action = "behind";
    result.detail = `원격보다 ${snap.behind}개 뒤처짐(다른 세션이 작업 중이라 자동 반영 보류)`;
  }
  return { ...result, snap: result.merged ? gitSnapshot() : snap };
}

// ---------------------------------------------------------------- ownership lock

function idleMs() {
  return CONFIG.idleTakeoverMinutes * 60 * 1000;
}
/** free | active | idle | abandoned | released */
export function lockStatus(lock) {
  if (!lock || !lock.session) return "free";
  if (lock.released) return "released";
  const alive = isAlive(lock.pid, lock.pidStart, lock.pidNs);
  const age = nowMs() - Date.parse(lock.heartbeatAt || lock.acquiredAt || 0);
  if (alive === false) return "abandoned";
  if (alive === null && age > CONFIG.abandonAfterHoursWithoutPid * 3600 * 1000) return "abandoned";
  if (age > idleMs()) return "idle";
  return "active";
}
function isOwner(lock, me) {
  if (!lock || lock.released) return false;
  if (lock.session === me.session) return true;
  return Boolean(process.env.AI_COLLAB_PARENT_SESSION && lock.session === process.env.AI_COLLAB_PARENT_SESSION);
}
function lastEventOf(session) {
  return readJsonl(P.checkpoints).filter((c) => c.session === session).pop() || null;
}
/** A dead owner whose last recorded step was not the end of a turn stopped mid-work (crash, usage limit, kill). */
export function endedMidWork(lock) {
  if (lockStatus(lock) !== "abandoned") return false;
  const last = lastEventOf(lock.session);
  return !last || !["stop", "session_end", "lock_release"].includes(last.event);
}
function describeLock(lock) {
  const st = lockStatus(lock);
  if (st === "free") return "소유자 없음";
  const who = `${AI_LABEL[lock.ai] || lock.ai} 세션 ${String(lock.session).slice(0, 8)}`;
  const mins = Math.round((nowMs() - Date.parse(lock.heartbeatAt || lock.acquiredAt)) / 60000);
  return {
    released: `${who}가 정상 종료하며 반납함(${lock.releasedAt})`,
    active: `${who}가 작업 중(마지막 활동 ${mins}분 전, 마지막 단계 ${lastEventOf(lock.session)?.event || "-"}, 작업: ${lock.task || "-"})${lock.pid && isAlive(lock.pid, lock.pidStart, lock.pidNs) === null ? " — 이 실행환경(샌드박스)에서는 프로세스 생존을 확인할 수 없어 활동 시각으로 판단" : ""}`,
    idle: `${who} 보유, ${mins}분간 활동 없음 → 소스 수정 시 자동 인계됨`,
    abandoned: endedMidWork(lock)
      ? `${who}가 작업 도중 비정상 종료됨(프로세스 없음, 마지막 활동 ${mins}분 전, 마지막 단계 ${lastEventOf(lock.session)?.event || "-"}) → 미커밋 변경 확인 후 인계`
      : `${who}가 턴을 마친 뒤 종료됨(마지막 활동 ${mins}분 전) → 소스 수정 시 자동 인계`,
  }[st];
}

/** Takes or refreshes ownership before a write. Returns {ok, reason, takeover}. */
export function ensureEditLock(me, task) {
  return withMutex(() => {
    const lock = readJson(P.lock);
    const st = lockStatus(lock);
    if (isOwner(lock, me)) {
      writeJson(P.lock, { ...lock, heartbeatAt: nowIso() });
      return { ok: true };
    }
    if (st === "active") {
      return {
        ok: false,
        reason:
          `[ai-collab] 소스 수정 차단: 이 작업 트리는 ${describeLock(lock)}. ` +
          `동시에 수정하면 충돌합니다. 읽기·분석은 계속 가능합니다. 병렬 작업이 필요하면 ` +
          `'node scripts/ai-collab/collab.mjs worktree add <이름>'으로 별도 worktree를 만들거나, 사용자가 직접 ` +
          `'! node scripts/ai-collab/collab.mjs lock takeover --yes'로 인계를 승인해야 합니다. AI가 스스로 takeover하지 마세요.`,
      };
    }
    const previous = lock && st !== "free" ? { ai: lock.ai, session: lock.session, status: st, heartbeatAt: lock.heartbeatAt } : null;
    const snap = gitSnapshot();
    // Uncommitted files left by the previous owner: stop the first write once so the new session looks before it overwrites.
    if (previous && previous.session !== me.session && snap.dirty.length) {
      const ack = readJson(P.ack);
      const acked = ack && ack.session === me.session && ack.previous === previous.session && nowMs() - Date.parse(ack.at) < 30 * 60 * 1000;
      if (!acked) {
        writeJson(P.ack, { session: me.session, previous: previous.session, at: nowIso(), dirty: snap.dirty.slice(0, 40) });
        return {
          ok: false,
          reason:
            `[ai-collab] 인계 전 확인 필요: 이전 ${AI_LABEL[previous.ai] || previous.ai} 세션(${previous.status})이 남긴 미커밋 변경 ${snap.dirty.length}개가 있습니다: ${snap.dirty.slice(0, 15).join(", ")}${snap.dirty.length > 15 ? " …" : ""}. ` +
            `먼저 'git status'와 'git diff'로 내용을 확인하고 이어서 할 작업인지 판단하세요. 지우거나 초기화하지 마세요. 확인 후 같은 수정을 다시 시도하면 소유권이 인계됩니다.`,
        };
      }
    }
    const next = {
      ai: me.ai,
      session: me.session,
      pid: me.pid || null,
      pidStart: me.pidStart || null,
      pidNs: pidNamespace(),
      acquiredAt: nowIso(),
      heartbeatAt: nowIso(),
      task: task || readJson(P.state, {})?.lastRequest?.summary || null,
      worktree: ROOT,
      branch: snap.branch,
      headAtAcquire: snap.head,
      previous,
    };
    writeJson(P.lock, next);
    const event = previous ? "lock_takeover" : "lock_acquire";
    appendJsonl(P.checkpoints, { at: nowIso(), ai: me.ai, session: me.session, event, head: snap.head, branch: snap.branch, dirty: snap.dirty.slice(0, 40), note: previous ? `이전 소유자 ${previous.ai}(${previous.status})에게서 인계` : "" });
    return { ok: true, takeover: previous };
  });
}
function heartbeat(me) {
  withMutex(() => {
    const lock = readJson(P.lock);
    if (isOwner(lock, me)) writeJson(P.lock, { ...lock, heartbeatAt: nowIso() });
  });
}
function releaseLock(me, { force = false, note = "" } = {}) {
  return withMutex(() => {
    const lock = readJson(P.lock);
    if (!lock || lock.released) return false;
    if (!force && !isOwner(lock, me)) return false;
    writeJson(P.lock, { ...lock, released: true, releasedAt: nowIso(), releasedBy: me.ai, releaseNote: note });
    return true;
  });
}

// ---------------------------------------------------------------- checkpoints and state

export function checkpoint(me, event, { note = "", status = null, throttle = false } = {}) {
  if (throttle) {
    const last = readJsonl(P.checkpoints).filter((c) => c.session === me.session && c.event === event).pop();
    if (last && nowMs() - Date.parse(last.at) < CONFIG.checkpointThrottleSeconds * 1000) return null;
  }
  const snap = gitSnapshot();
  const entry = { at: nowIso(), ai: me.ai, session: me.session, event, status, head: snap.head, branch: snap.branch, dirty: snap.dirty.slice(0, 40), dirtyCount: snap.dirty.length, note: redact(note).slice(0, 500) };
  appendJsonl(P.checkpoints, entry);
  return entry;
}
function recordSession(me, patch) {
  withMutex(() => {
    const state = readJson(P.state, {});
    const sessions = state.sessions || {};
    sessions[me.session] = { ...(sessions[me.session] || { ai: me.ai, startedAt: nowIso() }), ...patch, ai: me.ai, pid: me.pid || null, pidStart: me.pidStart || null, lastSeenAt: nowIso() };
    const trimmed = Object.fromEntries(Object.entries(sessions).sort((a, b) => Date.parse(b[1].lastSeenAt) - Date.parse(a[1].lastSeenAt)).slice(0, 12));
    writeJson(P.state, { ...state, sessions: trimmed, lastSessionByAi: { ...(state.lastSessionByAi || {}), [me.ai]: me.session } });
  });
}
function recordRequest(me, prompt) {
  const text = redact(prompt).replace(/\s+/g, " ").trim().slice(0, CONFIG.requestMaxChars);
  if (!text) return;
  withMutex(() => {
    const state = readJson(P.state, {});
    writeJson(P.state, { ...state, lastRequest: { ai: me.ai, session: me.session, at: nowIso(), summary: text.slice(0, 160), text } });
  });
}

// ---------------------------------------------------------------- briefing

function handoffExcerpt() {
  try {
    const lines = fs.readFileSync(path.join(ROOT, "docs/HANDOFF.md"), "utf8").split("\n");
    const start = lines.findIndex((l, i) => i > 2 && l.startsWith("## "));
    if (start < 0) return "";
    const end = lines.findIndex((l, i) => i > start && (l.startsWith("## ") || l === "---"));
    const section = lines.slice(start, end < 0 ? undefined : end).filter((l) => l.trim());
    return section
      .slice(0, CONFIG.handoffExcerptLines)
      .map((l) => (l.length > 220 ? l.slice(0, 220) + "…" : l))
      .join("\n");
  } catch {
    return "";
  }
}

export function buildBriefing(me, { sync = null } = {}) {
  const lock = readJson(P.lock);
  const st = lockStatus(lock);
  const snap = sync?.snap || gitSnapshot();
  const state = readJson(P.state, {});
  const cps = readJsonl(P.checkpoints);
  const lastOther = [...cps].reverse().find((c) => c.session !== me.session);
  const lastAny = cps[cps.length - 1];
  const delegations = readJsonl(P.delegations).slice(-3);
  const running = readJson(P.running);
  const runningAlive = running && isAlive(running.pid, running.pidStart, running.pidNs);
  const out = [];
  out.push(`[ai-collab 자동 상태 확인] 현재 AI: ${AI_LABEL[me.ai]} (세션 ${String(me.session).slice(0, 8)})${process.env.AI_COLLAB_DEPTH ? ` · 위임 실행(depth ${process.env.AI_COLLAB_DEPTH}, 추가 위임·push·배포 금지)` : ""}`);
  out.push(`- 작업 트리 소유권: ${isOwner(lock, me) ? "이 세션이 보유" : describeLock(lock)}`);
  if (endedMidWork(lock)) {
    out.push(`- 주의: 이전 세션이 정상 종료 기록 없이 끝났습니다. 아래 미커밋 변경과 마지막 체크포인트를 먼저 확인하고, 다른 AI의 변경을 지우거나 초기화하지 마세요.`);
  }
  const ab = snap.upstream ? `${snap.upstream} 대비 ahead ${snap.ahead} / behind ${snap.behind}` : "업스트림 없음";
  out.push(`- Git: ${snap.branch} @ ${snap.head} "${(snap.subject || "").slice(0, 80)}" · ${ab}`);
  if (sync) {
    const parts = [];
    if (sync.fetchError) parts.push(`fetch 실패(${sync.fetchError})`);
    if (sync.action !== "none") parts.push(sync.detail);
    if (parts.length) out.push(`- 동기화: ${parts.join(" · ")}`);
  }
  out.push(`- 미커밋 변경 ${snap.dirty.length}개${snap.dirty.length ? ": " + snap.dirty.slice(0, 12).join(", ") + (snap.dirty.length > 12 ? " …" : "") : ""}`);
  if (lastOther) out.push(`- 다른 세션의 마지막 체크포인트: ${lastOther.at} ${AI_LABEL[lastOther.ai] || lastOther.ai} ${lastOther.event}${lastOther.status ? `(${lastOther.status})` : ""} @ ${lastOther.head}${lastOther.note ? ` — ${lastOther.note}` : ""}`);
  else if (lastAny) out.push(`- 마지막 체크포인트: ${lastAny.at} ${lastAny.event}${lastAny.note ? ` — ${lastAny.note}` : ""}`);
  if (state.lastRequest) out.push(`- 최근 사용자 요청(${AI_LABEL[state.lastRequest.ai] || state.lastRequest.ai}, ${state.lastRequest.at}): "${state.lastRequest.text.slice(0, 300)}${state.lastRequest.text.length > 300 ? "…" : ""}"`);
  if (runningAlive) out.push(`- 진행 중 위임: ${running.from}→${running.to} ${running.mode} (${running.id}) 시작 ${running.startedAt}`);
  for (const d of delegations) out.push(`- 최근 위임: ${d.at} ${d.from}→${d.to} ${d.mode} ${d.status}${d.kind ? `(${d.kind})` : ""} 결과 ${d.resultPath || "-"}`);
  const handoff = handoffExcerpt();
  if (handoff) out.push(`- docs/HANDOFF.md 최신 항목(전체는 파일 참조):\n${handoff}`);
  out.push(
    `- 규칙: AGENTS.md 전체 적용(SESSION_LOCK·HANDOFF 절차 포함). 소스 수정 시 소유권은 Hook이 자동 확보합니다. ` +
      `주요 단계마다 'node scripts/ai-collab/collab.mjs checkpoint "<요약>"'. 막히면 'node scripts/ai-collab/collab.mjs delegate --to ${me.ai === "claude" ? "codex" : "claude"} --mode analyze|review|implement "<작업>"' (AGENTS.md의 위임 기준 참조).`,
  );
  return out.join("\n");
}

// ---------------------------------------------------------------- command guard

const DANGEROUS = [
  [/\bgit\s+reset\b[^;&|]*--hard\b/, "git reset --hard"],
  [/\bgit\s+push\b[^;&|]*(\s-f\b|\s--force\b|\s--force-with-lease\b|\s\+\S)/, "강제 push"],
  [/\bgit\s+clean\b[^;&|]*\s-[a-zA-Z]*[fdx]/, "git clean (미추적 파일 일괄 삭제)"],
  [/\bgit\s+checkout\s+(--\s+)?\.(\s|$)|\bgit\s+restore\s+(--\S+\s+)*\.(\s|$)/, "작업 트리 변경 일괄 폐기"],
  [/\bgit\s+stash\s+(drop|clear)\b/, "stash 삭제"],
  [/\bgit\s+branch\s+-D\b/, "브랜치 강제 삭제"],
  [/\brm\s+-[a-zA-Z]*r[a-zA-Z]*\s+(-[a-zA-Z]+\s+)*(\/|~|\$HOME|\.|\.\/?|\.git|\*)(\s|$)/, "작업 트리·홈 디렉터리 일괄 삭제"],
  [/\bfirebase\s+firestore:delete\b|\bfirebase\s+database:remove\b/, "운영 데이터 삭제"],
  [/--dangerously-(skip-permissions|bypass-approvals-and-sandbox|bypass-hook-trust)/, "권한·샌드박스 우회 플래그"],
];
// Credential stores. Any command or file tool that names one is refused, whatever the reader
// (cat, python, node, grep, jq, base64, cp ...): only the deploy wrapper reads them, by itself.
const SECRET_PATH = /resetedu\/cloudflare(\/|\b|$)|\.codex\/auth\.json|\.claude\/\.credentials|\.config\/gcloud(\/|\b|$)|\.wrangler\/config|\.dev\.vars\b/;
// Metadata only: listing, permissions and existence tests never print contents.
const SECRET_META_ONLY = /^\s*(ls|stat|chmod|test|\[)\b[^;&|<>`$()]*$/;
const SECRET_DENY = "[ai-collab] 보안 위험 차단: 인증정보 파일(배포 토큰 등)은 어떤 방법으로도 읽거나 복사하지 않습니다. 토큰 상태는 'python3 scripts/cloudflare-deploy.py register'가 값 표시 없이 확인합니다.";
const HOME_DIR = process.env.HOME || "";
const SECRET_DIRS = HOME_DIR ? [".config/resetedu/cloudflare", ".codex", ".claude", ".config/gcloud", ".wrangler"].map((d) => path.join(HOME_DIR, d)) : [];

/** True when a file tool path is a credential store or a folder a search would walk into one from. */
export function touchesSecretPath(p) {
  const raw = String(p || "");
  if (!raw) return false;
  const abs = path.resolve(raw.replace(/^~(?=\/|$)/, HOME_DIR));
  if (SECRET_PATH.test(abs)) return true;
  return false;
}
function searchReachesSecret(p) {
  const raw = String(p || "");
  if (!raw) return false;
  const abs = path.resolve(raw.replace(/^~(?=\/|$)/, HOME_DIR));
  if (touchesSecretPath(abs)) return true;
  return SECRET_DIRS.some((d) => d === abs || d.startsWith(abs + path.sep));
}

const CHILD_FORBIDDEN = [
  [/\bgit\s+push\b/, "위임 실행 중 push"],
  [/\bcf:deploy|cloudflare-deploy\.py\s+(workers|pages|prepare-pages)|\bwrangler\s+(deploy|pages\s+deploy|versions\s+deploy)\b/, "위임 실행 중 운영 배포"],
  [/collab\.mjs\s+delegate\b/, "재귀 위임"],
];
const WRITE_LIKE = /\bgit\s+(commit|merge|rebase|cherry-pick|revert|am|apply|checkout|switch|stash|pull|rm|mv)\b|\bsed\s+-i\b|\bperl\s+-p?i\b|\btee\b|\bnpm\s+(install|ci|uninstall)\b|\bmv\s|\bcp\s|\brm\s|\bmkdir\s|\btouch\s|>\s*[^&\s|]/;

/** Quoted text is data (echo, grep, commit messages) unless it is handed to a shell interpreter. */
function stripQuoted(cmd) {
  let c = cmd;
  // Here-documents fed to a shell are code; any other here-document is data.
  if (!/\b(ba|z|da)?sh\s+(-s\s+)?<</.test(c)) c = c.replace(/<<-?\s*'?"?(\w+)'?"?[\s\S]*?\n\1\b/g, " ");
  if (/\b(ba|z|da)?sh\s+-[a-z]*c\b|\beval\b|\bxargs\b|\bsource\b|\bpython3?\s+-c\b|\bnode\s+-e\b/.test(c)) return c;
  return c.replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, "''");
}

export function checkCommand(command) {
  const raw = String(command || "");
  const cmd = stripQuoted(raw);
  // Checked on the raw text: a quoted path is still read by the command around it.
  if (SECRET_PATH.test(raw) && !SECRET_META_ONLY.test(raw)) return { deny: SECRET_DENY };
  if (/collab\.mjs\s+lock\s+takeover\b/.test(cmd)) return { deny: "작업 소유권 강제 인계는 사용자가 직접 '! node scripts/ai-collab/collab.mjs lock takeover --yes'로만 실행합니다." };
  for (const [re, label] of DANGEROUS) if (re.test(cmd)) return { deny: `[ai-collab] 데이터 손실·보안 위험 명령 차단: ${label}. AGENTS.md 규칙상 자동 실행하지 않습니다. 꼭 필요하면 사용자에게 이유와 대상을 보고하고 사용자가 직접 실행하게 하세요.` };
  if (Number(process.env.AI_COLLAB_DEPTH || 0) >= 1) {
    for (const [re, label] of CHILD_FORBIDDEN) if (re.test(cmd)) return { deny: `[ai-collab] ${label} 금지: 위임받은 작업은 분석·수정·테스트까지만 하고 결과를 호출한 AI에게 돌려줍니다.` };
  }
  // Redirects to /dev/null, fd duplication and temp paths do not touch the checkout.
  const scrubbed = cmd.replace(/\d*>{1,2}\s*(\/dev\/null|&\d|\/tmp\/\S*)/g, " ");
  return { deny: null, writeLike: WRITE_LIKE.test(scrubbed) };
}

// ---------------------------------------------------------------- failures

function commandClass(cmd) {
  if (/npm\s+(run\s+)?test|node\s+--test|playwright/.test(cmd)) return "test";
  if (/npm\s+run\s+build|next\s+build|\btsc\b|prepare-pages/.test(cmd)) return "build";
  if (/cf:deploy|cloudflare-deploy|wrangler/.test(cmd)) return "deploy";
  return null;
}
function failedFromResponse(input, event) {
  if (/Failure$/.test(event || input.hook_event_name || "")) return true;
  const r = input.tool_response;
  if (r && typeof r === "object") {
    for (const k of ["exit_code", "exitCode", "returnCode", "code"]) if (typeof r[k] === "number") return r[k] !== 0;
    if (r.interrupted === true) return true;
  }
  const text = typeof r === "string" ? r : JSON.stringify(r || "");
  const m = text.match(/exit(?:[_ ]?code)["':\s]*(\d+)/i);
  return m ? Number(m[1]) !== 0 : false;
}
// Actual error messages only: a word such as "sandbox" in normal output is not an environment failure.
const ENV_ERROR = /bwrap: |Unexpected capabilities but not setuid|requires bubblewrap|Read-only file system|\bEROFS\b|Operation not permitted|sandbox (denied|error)|hit your (usage )?limit|usage limit (reached|exceeded)|rate limit (reached|exceeded)|quota exceeded|overloaded_error|503 Service Unavailable/i;

function trackFailure(me, input, event) {
  const cmd = String(input.tool_input?.command || "");
  const text = JSON.stringify(input.tool_response || input.error || "").slice(0, 4000);
  const failed = failedFromResponse(input, event);
  const other = me.ai === "claude" ? "codex" : "claude";
  const delegateHint = (mode) => `node scripts/ai-collab/collab.mjs delegate --to ${other} --mode ${mode} "<실패한 명령, 오류 요약, 시도한 해결책>"`;
  if (failed && ENV_ERROR.test(text)) {
    return `[ai-collab] 실행환경 오류(샌드박스·권한·사용량 제한)로 보입니다. 같은 시도를 반복하지 말고, 원인을 체크포인트로 남긴 뒤 다른 AI 사용을 검토하세요: ${delegateHint("analyze")}. 현재 실행환경이 명령 자체를 막으면 사용자가 일반 터미널에서 'node scripts/ai-collab/collab.mjs status'로 상태를 확인하고 다른 AI로 재개할 수 있습니다.`;
  }
  const cls = commandClass(cmd);
  if (!cls) return null;
  return withMutex(() => {
    const failures = readJson(P.failures, {});
    const key = `${me.session}:${cls}`;
    if (!failed) {
      delete failures[key];
      writeJson(P.failures, failures);
      return null;
    }
    const entry = { count: (failures[key]?.count || 0) + 1, lastAt: nowIso(), sample: redact(cmd).slice(0, 200) };
    failures[key] = entry;
    writeJson(P.failures, failures);
    if (entry.count >= CONFIG.repeatedFailureThreshold && entry.count % CONFIG.repeatedFailureThreshold === 0) {
      checkpoint(me, "repeated_failure", { note: `${cls} ${entry.count}회 연속 실패: ${entry.sample}`, status: "blocked" });
      return `[ai-collab] ${cls} 단계가 ${entry.count}회 연속 실패했습니다. 같은 수정을 반복하기 전에 다른 AI에게 원인 분석을 맡기는 것을 검토하세요: ${delegateHint("analyze")}`;
    }
    return null;
  });
}

// ---------------------------------------------------------------- hooks

function readStdin() {
  try {
    if (process.stdin.isTTY) return {};
    const raw = fs.readFileSync(0, "utf8");
    return raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
function identity(ai, input) {
  const agent = findAgentProcess();
  const session = String(input.session_id || input.thread_id || process.env.AI_COLLAB_SESSION || `${ai}-${agent?.pid || process.ppid}`);
  return { ai, session, pid: agent?.pid || null, pidStart: agent?.start || null };
}
function emitContext(event, text) {
  if (!text) return;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }) + "\n");
}

function takeoverNote(prev) {
  const dirty = gitSnapshot().dirty;
  return `[ai-collab] 작업 트리 소유권을 ${AI_LABEL[prev.ai] || prev.ai} 세션(${prev.status})에게서 인계받았습니다. 미커밋 변경 ${dirty.length}개${dirty.length ? `(${dirty.slice(0, 8).join(", ")})` : ""}는 이전 작업일 수 있으니 지우거나 덮어쓰지 말고 확인 후 이어서 작업하세요.`;
}

export function handleHook(ai, event, input) {
  const me = identity(ai, input);
  const child = Number(process.env.AI_COLLAB_DEPTH || 0) >= 1;
  switch (event) {
    case "SessionStart": {
      recordSession(me, { source: input.source || null, depth: Number(process.env.AI_COLLAB_DEPTH || 0) });
      const lock = readJson(P.lock);
      const otherActive = lockStatus(lock) === "active" && !isOwner(lock, me);
      const sync = child ? null : safeSync({ fetch: true, allowMerge: !otherActive });
      checkpoint(me, "session_start", { note: input.source ? `source=${input.source}` : "" });
      return { context: buildBriefing(me, { sync }) };
    }
    case "UserPromptSubmit": {
      recordSession(me, {});
      if (!child) recordRequest(me, input.prompt || "");
      heartbeat(me);
      checkpoint(me, "request", { note: (input.prompt || "").replace(/\s+/g, " ").slice(0, 200) });
      const lock = readJson(P.lock);
      if (lockStatus(lock) === "active" && !isOwner(lock, me)) return { context: `[ai-collab] 현재 ${describeLock(lock)}. 이 세션은 읽기·분석만 하고, 소스 수정이 필요하면 사용자에게 알리세요.` };
      return {};
    }
    case "PreToolUse": {
      const tool = String(input.tool_name || "");
      const command = input.tool_input?.command ?? input.tool_input?.cmd;
      const cmdText = Array.isArray(command) ? command.join(" ") : command;
      if (typeof cmdText === "string") {
        const verdict = checkCommand(cmdText);
        if (verdict.deny) return { deny: verdict.deny };
        if (verdict.writeLike) {
          const r = ensureEditLock(me);
          if (!r.ok) return { deny: r.reason };
          if (r.takeover) return { context: takeoverNote(r.takeover) };
        }
        return {};
      }
      const ti = input.tool_input || {};
      if (/^(Read|NotebookRead|view|read_file)$/.test(tool) && (touchesSecretPath(ti.file_path) || touchesSecretPath(ti.path))) return { deny: SECRET_DENY };
      if (/^(Grep|Glob|grep|search)$/.test(tool) && (searchReachesSecret(ti.path) || SECRET_PATH.test(String(ti.pattern || "") + String(ti.glob || "")))) return { deny: SECRET_DENY };
      if (EDIT_TOOLS.test(tool) && (touchesSecretPath(ti.file_path) || touchesSecretPath(ti.notebook_path))) return { deny: SECRET_DENY };
      if (EDIT_TOOLS.test(tool)) {
        if (process.env.AI_COLLAB_MODE === "readonly") return { deny: "[ai-collab] 읽기 전용 위임 작업에서는 파일을 수정할 수 없습니다. 제안할 변경을 결과에 적어 주세요." };
        const r = ensureEditLock(me);
        if (!r.ok) return { deny: r.reason };
        if (r.takeover) return { context: takeoverNote(r.takeover) };
      }
      return {};
    }
    case "PostToolUse":
    case "PostToolUseFailure": {
      heartbeat(me);
      const tool = String(input.tool_name || "");
      if (EDIT_TOOLS.test(tool)) checkpoint(me, "edit", { throttle: true, note: String(input.tool_input?.file_path || "").replace(ROOT + "/", "") });
      if (input.tool_input?.command !== undefined) {
        const hint = trackFailure(me, input, event);
        if (hint) return { context: hint };
      }
      return {};
    }
    case "Stop": {
      heartbeat(me);
      checkpoint(me, "stop", { note: String(input.last_assistant_message || "").replace(/\s+/g, " ").slice(0, 200) });
      return {};
    }
    case "SessionEnd": {
      checkpoint(me, "session_end", { note: input.reason ? `reason=${input.reason}` : "" });
      releaseLock(me, { note: "session end" });
      recordSession(me, { endedAt: nowIso() });
      return {};
    }
    default:
      return {};
  }
}

// ---------------------------------------------------------------- delegation

function binFor(to) {
  return to === "codex" ? process.env.COLLAB_CODEX_BIN || "codex" : process.env.COLLAB_CLAUDE_BIN || "claude";
}
function classify(code, timedOut, text) {
  if (timedOut) return "timeout";
  if (code === 0) return null;
  if (/usage limit|rate[ -]?limit|429|quota|limit (reached|exceeded)|hit your limit|credit balance/i.test(text)) return "usage_limit";
  if (/overloaded|5\d\d\b|service unavailable|ECONNRESET|ETIMEDOUT|ENOTFOUND|network error|stream disconnected/i.test(text)) return "service";
  if (/bubblewrap|bwrap|sandbox/i.test(text)) return "sandbox";
  if (/not logged in|please log ?in|unauthori[sz]ed|401|authentication/i.test(text)) return "auth";
  if (/ENOENT|command not found|not found/i.test(text) && code === 127) return "missing";
  return "error";
}
function delegationArgs(to, mode, resultFile) {
  const readOnly = mode !== "implement";
  if (to === "codex") return ["exec", "-s", readOnly ? "read-only" : "workspace-write", "-C", ROOT, "--ephemeral", "-o", resultFile, "-"];
  const turns = String(CONFIG.delegation.claudeMaxTurns[mode] || 40);
  const disallowed = ["Bash(git push:*)", "Bash(git reset:*)", "Bash(git clean:*)", "Bash(npm run cf:deploy:*)", "Bash(python3 scripts/cloudflare-deploy.py:*)", "Bash(npx wrangler:*)", "Bash(wrangler:*)"];
  if (readOnly) disallowed.push("Edit", "Write", "MultiEdit", "NotebookEdit");
  return ["-p", "--output-format", "text", "--max-turns", turns, "--permission-mode", readOnly ? "default" : "acceptEdits", "--disallowedTools", ...disallowed];
}
function delegationPrompt(from, to, mode, task) {
  const modeText = {
    analyze: "원인 분석과 해결 방안 제시. 파일을 수정하지 말고, 근거(파일:줄, 명령 결과)와 권장 수정안을 보고하세요.",
    review: "코드 검토. 현재 변경(git diff, 최근 커밋)을 읽고 결함·회귀 위험·보호 기능 영향을 심각도 순으로 보고하세요. 파일을 수정하지 마세요.",
    implement: "구현. 요청 범위의 파일만 수정하고, 관련 테스트(npm test 등)를 실행해 결과를 보고하세요. 커밋·push·배포·운영 데이터 변경은 하지 마세요. 끝에 변경 파일 목록과 남은 문제를 적으세요.",
  }[mode];
  return [
    `당신은 ${AI_LABEL[from]}가 scripts/ai-collab을 통해 위임한 ${AI_LABEL[to]} 작업자입니다 (위임 깊이 1).`,
    `작업 디렉터리: ${ROOT}. 저장소의 AGENTS.md 규칙을 모두 따르세요(보호 기능, 운영 데이터 보호, 인증정보 비노출).`,
    `추가 위임, git push, 운영 배포, 세션 잠금 변경, 다른 AI 변경 삭제는 금지입니다. 사용자에게 질문할 수 없으니 불확실하면 가정과 확인할 점을 결과에 적으세요.`,
    `모드: ${mode} — ${modeText}`,
    "",
    "## 작업",
    task,
  ].join("\n");
}

function runOnce(to, args, prompt, env, timeoutSec, logFile) {
  return new Promise((resolve) => {
    const child = spawn(binFor(to), args, { cwd: ROOT, env, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
      setTimeout(() => child.kill("SIGKILL"), 5000).unref();
    }, timeoutSec * 1000);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (e) => (stderr += `\n${e.message}`));
    child.on("close", (code) => {
      clearTimeout(timer);
      fs.writeFileSync(logFile, redact(stderr).slice(-20000));
      resolve({ code: code ?? (child.killed ? 143 : 127), timedOut, stdout, stderr, pid: child.pid });
    });
    child.stdin.on("error", () => {});
    child.stdin.end(prompt);
  });
}

function delegationBudget(from) {
  const all = readJsonl(P.delegations).filter((d) => d.from === from);
  const t = nowMs();
  const inWindow = all.filter((d) => t - Date.parse(d.at) < CONFIG.delegation.windowHours * 3600 * 1000).length;
  const inDay = all.filter((d) => t - Date.parse(d.at) < 24 * 3600 * 1000).length;
  if (inWindow >= CONFIG.delegation.maxCallsPerWindow) return `최근 ${CONFIG.delegation.windowHours}시간 위임 한도(${CONFIG.delegation.maxCallsPerWindow}회) 도달`;
  if (inDay >= CONFIG.delegation.maxCallsPerDay) return `하루 위임 한도(${CONFIG.delegation.maxCallsPerDay}회) 도달`;
  return null;
}

export async function delegate({ from, to, mode, task, timeoutSec }) {
  if (!AIS.includes(to) || to === from) throw new Error("--to는 호출한 AI와 다른 claude 또는 codex여야 합니다.");
  if (!["analyze", "review", "implement"].includes(mode)) throw new Error("--mode는 analyze, review, implement 중 하나입니다.");
  if (!task || !task.trim()) throw new Error("위임할 작업 내용을 적어 주세요.");
  const depth = Number(process.env.AI_COLLAB_DEPTH || 0);
  if (depth >= CONFIG.delegation.maxDepth) return { status: "refused", reason: `위임 깊이 한도(${CONFIG.delegation.maxDepth}) — 위임받은 작업에서는 다시 위임하지 않습니다.` };
  const budget = delegationBudget(from);
  if (budget) return { status: "refused", reason: budget };
  const running = readJson(P.running);
  if (running && isAlive(running.pid, running.pidStart, running.pidNs) !== false && nowMs() - Date.parse(running.startedAt) < 2 * 3600 * 1000) return { status: "refused", reason: `다른 위임(${running.id})이 아직 실행 중입니다.` };

  const state = readJson(P.state, {});
  const parentSession = process.env.AI_COLLAB_SESSION || state.lastSessionByAi?.[from] || `${from}-manual`;
  const me = { ai: from, session: parentSession, pid: findAgentProcess()?.pid || null, pidStart: findAgentProcess()?.start || null };
  if (mode === "implement") {
    const r = ensureEditLock(me, `위임 구현(${to}): ${task.slice(0, 80)}`);
    if (!r.ok) return { status: "refused", reason: r.reason };
  }
  const id = `${new Date(nowMs()).toISOString().replace(/[-:]/g, "").slice(0, 15)}-${from}-to-${to}-${crypto.randomBytes(2).toString("hex")}`;
  const dir = path.join(STATE_DIR, "delegations", id);
  fs.mkdirSync(dir, { recursive: true });
  const resultFile = path.join(dir, "result.md");
  const prompt = delegationPrompt(from, to, mode, task);
  fs.writeFileSync(path.join(dir, "prompt.md"), redact(prompt));
  const self = procInfo(process.pid);
  writeJson(P.running, { id, from, to, mode, pid: process.pid, pidStart: self?.start, pidNs: pidNamespace(), startedAt: nowIso() });
  checkpoint(me, "delegate_start", { note: `${to} ${mode}: ${task.slice(0, 160)}`, status: "in_progress" });

  const env = { ...process.env, AI_COLLAB_DEPTH: String(depth + 1), AI_COLLAB_PARENT_SESSION: parentSession, AI_COLLAB_MODE: mode === "implement" ? "implement" : "readonly", AI_COLLAB_DELEGATION_ID: id };
  delete env.CLAUDECODE; // a nested non-interactive run is intended here
  const timeoutSec_ = timeoutSec || CONFIG.delegation.timeoutSeconds[mode];
  let attempt = 0;
  let res;
  let kind;
  for (;;) {
    attempt += 1;
    res = await runOnce(to, delegationArgs(to, mode, resultFile), prompt, env, timeoutSec_, path.join(dir, `stderr-${attempt}.log`));
    kind = classify(res.code, res.timedOut, `${res.stderr}\n${res.stdout}`.slice(-8000));
    if (kind !== "service" || attempt > CONFIG.delegation.maxRetries) break;
    await new Promise((r) => setTimeout(r, Number(process.env.COLLAB_RETRY_DELAY_SECONDS ?? CONFIG.delegation.retryDelaySeconds) * 1000));
  }
  let result = "";
  try {
    result = fs.readFileSync(resultFile, "utf8");
  } catch {}
  if (!result.trim() && res.stdout.trim()) {
    result = res.stdout;
    fs.writeFileSync(resultFile, result);
  }
  const status = kind ? "failed" : "ok";
  const record = { at: nowIso(), id, from, to, mode, status, kind, attempts: attempt, exitCode: res.code, parentSession, resultPath: path.relative(ROOT, resultFile), task: redact(task).replace(/\s+/g, " ").slice(0, 200) };
  appendJsonl(P.delegations, record, 200);
  try {
    fs.rmSync(P.running);
  } catch {}
  const snap = gitSnapshot();
  checkpoint(me, "delegate_end", { note: `${to} ${mode} ${status}${kind ? `(${kind})` : ""}`, status: kind ? "blocked" : "in_progress" });
  return { ...record, result: result.slice(0, CONFIG.delegation.resultMaxChars), dirtyAfter: snap.dirty };
}

// ---------------------------------------------------------------- doctor

function codexHookTrust() {
  const script = `
const {spawn}=require('child_process');const p=spawn(${JSON.stringify(binFor("codex"))},['app-server'],{cwd:${JSON.stringify(ROOT)},stdio:['pipe','pipe','ignore']});
let buf='';const send=o=>p.stdin.write(JSON.stringify(o)+'\\n');
const t=setTimeout(()=>{console.log('null');p.kill();process.exit(0)},20000);
p.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\\n'))>=0){const line=buf.slice(0,i);buf=buf.slice(i+1);let m;try{m=JSON.parse(line)}catch{continue}
if(m.id===1){send({jsonrpc:'2.0',method:'initialized',params:{}});send({jsonrpc:'2.0',id:2,method:'hooks/list',params:{cwds:[${JSON.stringify(ROOT)}]}})}
if(m.id===2){clearTimeout(t);const hooks=(m.result?.data?.[0]?.hooks||[]).filter(h=>h.source==='project');console.log(JSON.stringify(hooks.map(h=>({event:h.eventName,trust:h.trustStatus}))));p.kill();process.exit(0)}}});
send({jsonrpc:'2.0',id:1,method:'initialize',params:{clientInfo:{name:'ai-collab-doctor',version:'1'},capabilities:{experimentalApi:true}}});`;
  const r = run(process.execPath, ["-e", script], { timeout: 25000 });
  try {
    return JSON.parse(r.out.split("\n").pop());
  } catch {
    return null;
  }
}

function doctor() {
  const rows = [];
  const add = (name, ok, detail) => rows.push({ name, ok, detail });
  add("node", true, process.version);
  const cv = run(binFor("codex"), ["--version"]);
  add("codex CLI", cv.ok, cv.out || cv.err);
  const cl = run(binFor("codex"), ["login", "status"], { timeout: 20000 });
  add("codex 로그인", cl.ok, (cl.out || cl.err).split("\n").pop().replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/, "[account]"));
  const clv = run(binFor("claude"), ["--version"]);
  add("claude CLI", clv.ok, clv.out || clv.err);
  const bw = run("bwrap", ["--ro-bind", "/", "/", "--dev", "/dev", "--proc", "/proc", "--unshare-user", "--unshare-pid", "--", "true"]);
  add("bubblewrap 실행", bw.ok, bw.ok ? run("sh", ["-c", "command -v bwrap"]).out : bw.err.split("\n")[0]);
  const sb = run(binFor("codex"), ["sandbox", "-P", ":workspace", "-C", ROOT, "--", "sh", "-c", "test -w . && echo ok"], { timeout: 30000 });
  add("Codex 샌드박스(workspace-write)", sb.out.includes("ok"), sb.out.includes("ok") ? "작업 트리 쓰기 가능, 외부 차단" : (sb.err || sb.out).split("\n")[0]);
  const claudeSettings = readJson(path.join(ROOT, ".claude/settings.json"), {});
  add("Claude Hook 설정", JSON.stringify(claudeSettings.hooks || {}).includes("ai-collab/collab.mjs"), ".claude/settings.json");
  const codexHooks = readJson(path.join(ROOT, ".codex/hooks.json"), {});
  add("Codex Hook 설정", JSON.stringify(codexHooks.hooks || {}).includes("ai-collab/collab.mjs"), ".codex/hooks.json");
  const trust = codexHookTrust();
  const untrusted = trust ? trust.filter((h) => h.trust !== "trusted") : null;
  add("Codex Hook 신뢰 승인", Boolean(trust && trust.length && !untrusted.length), trust ? (untrusted.length ? `미승인 ${untrusted.length}/${trust.length}개 — Codex에서 /hooks로 검토 후 신뢰(사용자 1회 조치)` : `${trust.length}개 모두 승인됨`) : "확인 실패");
  add("상태 폴더 gitignore", git(["check-ignore", "-q", ".ai-collab/lock.json"]).ok, ".ai-collab/");
  const agents = fs.existsSync(path.join(ROOT, "AGENTS.md")) && /@AGENTS\.md/.test(fs.readFileSync(path.join(ROOT, "CLAUDE.md"), "utf8"));
  add("공통 지침 연결", agents, "CLAUDE.md → @AGENTS.md, Codex는 AGENTS.md 자동 로드");
  return rows;
}

// ---------------------------------------------------------------- CLI

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) opts[key] = true;
      else {
        opts[key] = next;
        i += 1;
      }
    } else opts._.push(a);
  }
  return opts;
}
function detectAi() {
  if (process.env.AI_COLLAB_AI) return process.env.AI_COLLAB_AI;
  let pid = process.ppid;
  for (let i = 0; i < 15 && pid > 1; i += 1) {
    const p = procInfo(pid);
    if (!p) break;
    const argv = cmdline(pid).map((a) => path.basename(a)).join(" ");
    if (p.comm === "codex" || /\bcodex\b/.test(argv)) return "codex";
    if (p.comm === "claude" || /\bclaude\b/.test(argv)) return "claude";
    pid = p.ppid;
  }
  return "user";
}

const USAGE = `사용법: node scripts/ai-collab/collab.mjs <명령>
  status [--json]                      현재 작업 상태·소유권·체크포인트·HANDOFF 요약 (일반 터미널에서도 사용)
  checkpoint [--status in_progress|done|blocked] "<요약>"   주요 단계 기록
  sync                                 fetch 후 안전할 때만 fast-forward (push 없음)
  lock status | release | takeover --yes   작업 트리 소유권 확인·반납·사용자 승인 인계
  delegate --to codex|claude --mode analyze|review|implement [--timeout 초] [--task-file 파일] "<작업>"
  worktree add <이름> [--base 브랜치]   병렬 작업용 별도 worktree·브랜치 생성
  doctor                               설치·인증·샌드박스·Hook 상태 점검
  hook <claude|codex> <Event>          (Hook 전용) stdin JSON 처리`;

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const opts = parseArgs(rest);
  if (cmd === "hook") {
    const [ai, event] = opts._;
    let res = {};
    try {
      res = handleHook(AIS.includes(ai) ? ai : "claude", event, readStdin());
    } catch (e) {
      // A broken helper must never break the agent session.
      process.stderr.write(`[ai-collab] hook ${event} 내부 오류(무시하고 계속): ${e.message}\n`);
      process.exit(0);
    }
    if (res.deny) {
      process.stderr.write(res.deny + "\n");
      process.exit(2);
    }
    emitContext(event, res.context);
    return;
  }
  const ai = opts.ai || detectAi();
  const me = { ai: AIS.includes(ai) ? ai : "claude", session: process.env.AI_COLLAB_SESSION || readJson(P.state, {})?.lastSessionByAi?.[ai] || `${ai}-manual`, pid: null, pidStart: null };
  switch (cmd) {
    case "status": {
      if (opts.json) {
        console.log(JSON.stringify({ lock: readJson(P.lock), lockStatus: lockStatus(readJson(P.lock)), git: gitSnapshot(), state: readJson(P.state, {}), checkpoints: readJsonl(P.checkpoints).slice(-10), delegations: readJsonl(P.delegations).slice(-5) }, null, 2));
      } else console.log(buildBriefing({ ...me, session: ai === "user" ? "user" : me.session, ai: AIS.includes(ai) ? ai : "claude" }));
      return;
    }
    case "checkpoint": {
      const entry = checkpoint(me, "checkpoint", { note: opts._.join(" "), status: typeof opts.status === "string" ? opts.status : null });
      heartbeat(me);
      console.log(`체크포인트 기록: ${entry.at} ${entry.head} 미커밋 ${entry.dirtyCount}개`);
      return;
    }
    case "sync": {
      const lock = readJson(P.lock);
      const r = safeSync({ fetch: true, allowMerge: !(lockStatus(lock) === "active" && !isOwner(lock, me)) });
      console.log(JSON.stringify({ fetched: r.fetched, fetchError: r.fetchError, action: r.action, detail: r.detail, branch: r.snap.branch, head: r.snap.head, ahead: r.snap.ahead, behind: r.snap.behind }, null, 2));
      return;
    }
    case "lock": {
      const sub = opts._[0] || "status";
      const lock = readJson(P.lock);
      if (sub === "status") console.log(JSON.stringify({ status: lockStatus(lock), description: describeLock(lock), lock }, null, 2));
      else if (sub === "release") console.log(releaseLock(me, { force: Boolean(opts.force), note: "manual release" }) ? "소유권 반납" : "반납할 소유권 없음(소유자가 아니면 --force)");
      else if (sub === "takeover") {
        if (!opts.yes) {
          console.error("사용자 승인 인계입니다. 현재 소유 세션이 더 이상 수정하지 않는 것을 확인한 뒤 --yes를 붙여 실행하세요.");
          process.exit(1);
        }
        withMutex(() => writeJson(P.lock, { ...(lock || {}), released: true, releasedAt: nowIso(), releasedBy: "user", releaseNote: "user takeover" }));
        checkpoint({ ...me, ai: me.ai }, "lock_release", { note: `사용자가 소유권 인계 승인(이전 ${lock?.ai || "-"} ${String(lock?.session || "").slice(0, 8)})` });
        console.log("소유권을 해제했습니다. 다음에 소스를 수정하는 세션이 소유권을 가져갑니다.");
      } else console.log(USAGE);
      return;
    }
    case "delegate": {
      const to = String(opts.to || "");
      const mode = String(opts.mode || "analyze");
      const task = opts["task-file"] ? fs.readFileSync(String(opts["task-file"]), "utf8") : opts._.join(" ");
      const from = AIS.includes(opts.from) ? opts.from : AIS.includes(ai) ? ai : to === "codex" ? "claude" : "codex";
      const r = await delegate({ from, to, mode, task, timeoutSec: Number(opts.timeout) || null });
      if (r.status === "refused") {
        console.log(`[ai-collab] 위임하지 않음: ${r.reason}`);
        process.exit(3);
      }
      console.log(`[ai-collab] ${from}→${to} ${mode}: ${r.status}${r.kind ? ` (${r.kind})` : ""}, 시도 ${r.attempts}회, 결과 ${r.resultPath}`);
      if (r.kind === "usage_limit") console.log("상대 AI가 사용량 제한 상태입니다. 현재 AI로 계속하거나, 제한이 풀린 뒤 다시 시도하세요.");
      if (r.kind === "auth") console.log(`상대 AI 인증이 필요합니다. 사용자가 '! ${to === "codex" ? "codex login" : "claude"}'로 로그인해야 합니다.`);
      if (mode === "implement") console.log(`위임 후 미커밋 변경 ${r.dirtyAfter.length}개: ${r.dirtyAfter.slice(0, 20).join(", ")}\n호출한 AI가 git diff로 검토하고 테스트를 다시 실행한 뒤 커밋하세요.`);
      console.log("\n" + (r.result || "(결과 없음 — stderr 로그 확인)"));
      process.exit(r.status === "ok" ? 0 : 4);
      return;
    }
    case "worktree": {
      const [sub, name] = opts._;
      if (sub !== "add" || !/^[a-z0-9][a-z0-9-]{0,40}$/.test(name || "")) {
        console.error("사용법: worktree add <소문자-이름> [--base 브랜치]");
        process.exit(1);
      }
      const dir = path.join(path.dirname(ROOT), `${path.basename(ROOT)}.worktrees`, name);
      const base = typeof opts.base === "string" ? opts.base : "HEAD";
      const r = git(["worktree", "add", "-b", `collab/${name}`, dir, base]);
      console.log(r.ok ? `생성: ${dir} (브랜치 collab/${name}, 기준 ${base})\n새 worktree에는 node_modules와 .env.local이 없습니다. 테스트 전에 그 디렉터리에서 'npm ci'를 실행하세요(.env.local은 배포 빌드 때만 필요).\n그 디렉터리에서 AI를 실행하면 별도 소유권으로 병렬 작업합니다.` : `실패: ${r.err}`);
      process.exit(r.ok ? 0 : 1);
      return;
    }
    case "doctor": {
      const rows = doctor();
      for (const r of rows) console.log(`${r.ok ? "OK  " : "필요"} ${r.name}: ${r.detail}`);
      process.exit(rows.every((r) => r.ok) ? 0 : 1);
      return;
    }
    default:
      console.log(USAGE);
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`[ai-collab] ${e.message}`);
    process.exit(1);
  });
}
