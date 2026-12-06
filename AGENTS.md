# Cross-AI collaboration rules

This project is developed using both Claude Code and OpenAI Codex across different sessions. Both AI assistants must follow all rules in this file equally.

## Session start mandatory checklist

The hooks in `.claude/settings.json` (Claude Code) and `.codex/hooks.json` (Codex) run `scripts/ai-collab/collab.mjs` automatically at session start, on each user request, around tool calls and at the end of each turn. At session start they fetch, fast-forward when it is safe, and inject a status briefing: owner of the checkout, branch, HEAD, ahead/behind, uncommitted files, the other AI's last checkpoint, the latest user request, recent delegations and the newest `docs/HANDOFF.md` entry.

Before any work begins:
1. Read this file (AGENTS.md) in full.
2. Read the injected `[ai-collab 자동 상태 확인]` briefing. If it is missing (hooks not trusted yet, or a hook failed), run `node scripts/ai-collab/collab.mjs status` yourself.
3. Read `docs/HANDOFF.md` to understand what the previous session did and what remains. If the previous session left incomplete work, or the briefing reports that it ended mid-work, read the incomplete state and the uncommitted files before writing any new code.
4. Read `docs/ARCHITECTURE.md` to understand the system before modifying it.
5. Confirm the branch, HEAD and ahead/behind count from the briefing (or `git status -sb` and `git log --oneline -10`) and report them.
6. Do NOT discard, overwrite, or reset uncommitted working-tree changes without explicit user approval. They may be the other AI's unfinished work.
7. Confirm the exact scope of the user's current request before writing any code.
8. Identify which protected features (see below) might be affected by the requested change.
9. Ownership of the checkout is taken automatically by the hooks on the first edit (see "Session lock protocol"). For a task that changes source files, also record the task in `docs/SESSION_LOCK.md` and commit it with your first commit (Codex may commit it together with the work if `.git` is not writable in its sandbox).

## Remote sync policy

- The session-start hook runs `git fetch origin` (8 s limit) and reports ahead/behind. It fast-forwards (`git merge --ff-only`) only when local has no unpushed commits, no other live session owns the checkout, and no uncommitted file is touched by the incoming commits. Otherwise it changes nothing and reports `diverged` or `blocked`: report that to the user and do not merge, rebase or reset on your own. `node scripts/ai-collab/collab.mjs sync` runs the same check by hand.
- Push only within the user's request and the Delivery principle below (routine homepage work is carried through push). Never force push. Confirm intent before pushing anything outside that scope.
- If local is ahead by commits that include source sync or deployment changes, record the gap in the session report and remind the user to approve a push.
- Treat GitHub as the source of truth for collaboration with other sessions; keeping it in sync prevents divergence.

## Session lock protocol

The live lock is `.ai-collab/lock.json` in each worktree (gitignored, written by the hooks). It records the AI, session ID, agent process ID and a heartbeat, so a dead or idle owner is detected instead of blocking forever. `docs/SESSION_LOCK.md` remains the committed history of sessions.

- **Taking ownership**: the first edit (Claude `Edit`/`Write`, Codex `apply_patch`, or a writing shell command such as `git commit`, `sed -i`, `npm install`) takes ownership automatically when the checkout is free, released, idle for 15 minutes or more, or owned by a process that no longer exists. Reading and analysis never need ownership.
- **Conflicts**: while another live session has been active within 15 minutes, edits are refused with a message. Tell the user. Do not take over yourself: only the user runs `! node scripts/ai-collab/collab.mjs lock takeover --yes`. For real parallel work use `node scripts/ai-collab/collab.mjs worktree add <name>`, which creates a sibling worktree on branch `collab/<name>` with its own lock.
- **Abnormal end**: if the previous owner died mid-turn (usage limit, crash, closed terminal), the next session is told so with its last checkpoint and uncommitted files. Inspect them, keep them, and continue or report.
- **On session end**: Claude Code releases the lock in its `SessionEnd` hook. Codex has no end hook; its lock is treated as released once its process exits. In both cases update `docs/HANDOFF.md`, set `docs/SESSION_LOCK.md` back to "잠금 없음 (UNLOCKED)" if you set it, and commit.
- **Checkpoints**: hooks write `.ai-collab/checkpoints.jsonl` on each request, edit (throttled), turn end and delegation. At each major step (plan agreed, implementation done, tests passed, deploy done, blocked) also run `node scripts/ai-collab/collab.mjs checkpoint --status in_progress|done|blocked "<one-line summary>"` so the other AI can resume if this session stops unexpectedly.
- Local state (`.ai-collab/`) holds redacted request summaries and checkpoints only, never full conversations, credentials or customer data, and is never committed.

## Cross-AI delegation and verification

Use the other AI through `node scripts/ai-collab/collab.mjs delegate --to codex|claude --mode analyze|review|implement "<task>"` (Claude Code may also use the `codex:rescue` skill from the official `codex-plugin-cc` plugin). Write the task so it stands alone: goal, files, error output, what was already tried.

- **Check whether delegation helps, instead of asking the user to repeat the request, when**: this AI's execution environment fails (sandbox, permissions, missing tool); the same build or test fails three times in a row (the hooks will suggest it); repeated code fixes do not work; a test failure's cause is unclear; a design problem is complex; or the current AI reports a usage limit or a temporary service outage.
- **Cross-verify with `--mode review`** after changing payments, entitlements, ad conversion tracking, authentication, database access or deployment routing, before deploying. Do not delegate wording changes, small UI tweaks or other routine work.
- **Limits** (`scripts/ai-collab/config.json`): depth 1 (a delegated run cannot delegate again), 4 calls per 6 hours and 12 per day per calling AI, one delegation at a time, timeouts of 15 minutes (analyze, review) and 30 minutes (implement), one retry only for transient service errors, no retry for usage limits.
- **Safety**: `analyze` and `review` run read-only (Codex `-s read-only`, Claude without edit tools). `implement` runs in the same checkout under the caller's ownership (Codex `-s workspace-write`, Claude `acceptEdits`) and never commits. Delegated runs may not push, deploy, change the lock or delegate again; the hooks enforce this. The caller reviews `git diff`, reruns tests and commits. Production deployment stays with one AI, the one the user is working with.
- When the delegated AI is unavailable (usage limit, not logged in, sandbox error), the command says so. Continue with the current AI where possible and report the limitation. If the current environment cannot run commands at all, the user can run `node scripts/ai-collab/collab.mjs status` in a normal terminal and resume in the other AI.
- `node scripts/ai-collab/collab.mjs doctor` checks both CLIs, logins, bubblewrap, the Codex sandbox, both hook configurations and Codex hook trust.

## Commands the hooks refuse

The `PreToolUse` hook blocks these for both AIs (data loss or credential exposure): `git reset --hard`, any force push, `git clean -f…`, discarding all working-tree changes (`git checkout -- .`, `git restore .`), `git stash drop|clear`, `git branch -D`, recursive deletion of the checkout or home directory, Firestore/RTDB deletion commands, printing Cloudflare, Codex, Claude or gcloud credential files, and `--dangerously-*` permission or sandbox bypass flags. If one is truly needed, explain why to the user and let the user run it.

## HANDOFF.md update requirements

`docs/HANDOFF.md` must be updated at the END of every work session, including sessions that end abnormally due to context limits or errors.

Minimum required updates:
- "현재 상태" table: AI name, completion time, latest commit
- "완료한 작업" section: what was actually done (not intended)
- "미완료 작업" section: what was not completed and why
- "테스트 결과" table: actual test run results with counts

If the session ends before all work is complete, record the incomplete state explicitly. The next session must read this before writing any code.

## Protected features — must not break

The following features are designated critical. Any change that could affect them requires explicit scope justification and must be verified after the change:

- PC and mobile site header (account bar, main nav, hamburger menu)
- Login / logout / signup / dashboard buttons
- General online course list and detail pages
- Course purchase and payment flow (checkout → PortOne → confirm → enrollment)
- Payment completion and entitlement grant
- Course room access, lessons, and progress tracking
- Certificate and document issuance
- Prison education application and payment
- Prison education admin functions
- Admin page authentication and permission checks
- Google Ads purchase conversion tracking (`trackGoogleAdsPurchaseConversionOnce`)
- Naver PowerLink purchase conversion tracking
- Privacy consent and withdrawal
- Expert columns
- Cloudflare Pages and Worker routing (homepage origin, prison origin, account bar injection)
- Member course reviews (submit, edit, delete, public list, admin moderation)
- Psychological counseling application and admin functions
- Family education documents
- Daily check-in and daily reflection features
- Document verification (`/verify-document/`)
- Account find-ID feature
- Existing member information, Firebase Authentication as it is (no new Firebase integrations), enrollments and completion records, and Supabase data
- Ad conversion de-duplication (one Google Ads and one Naver conversion per order)
- Sentencing-material (양형자료) document issuance
- No feature change the user did not request

## Delivery principle (user directive, 2026-12-05)

- Carry routine homepage changes through implementation, verification, commit, push and production deployment. Do not stop at analysis or documentation.
- Minor issues (small UI differences, cosmetic or non-blocking findings) are not reasons to hold a deployment. Record them in `docs/HANDOFF.md` and continue.
- Do not repeatedly ask the user about minor technical choices. Decide reasonably within the requested scope and report the decision.
- If a critical problem appears (data loss, payment or authentication failure, a protected feature not working, a security issue), fix the cause and re-verify. Stop the deployment only when it cannot be resolved safely, keep the previous production version and rollback path, and report.
- These principles do not override the safety rules in this file: production data safety, protected features, clean committed release source, no force push, and no printing of credentials.

## Work completion and handoff procedure

After completing any work session:
1. Review all changed files with `git diff` and confirm no unintended changes.
2. Run `npm test` — do not proceed if any test fails.
3. Update `docs/HANDOFF.md` with the actual result of this session (not intended result).
4. If significant new features, decisions, or architectural changes were made, update `docs/CHANGELOG.md` and `docs/DECISIONS.md`.
5. Release the session lock: update `docs/SESSION_LOCK.md` to "잠금 없음 (UNLOCKED)" if you set it, and run `node scripts/ai-collab/collab.mjs checkpoint --status done "<summary>"`. Claude Code's `SessionEnd` hook releases `.ai-collab/lock.json`; Codex can run `node scripts/ai-collab/collab.mjs lock release`.
6. Commit with a clear message. Do not bundle unrelated changes in one commit.
7. Report the commit hash and test result to the user.
8. If the session ends before work is complete, record the incomplete state and next steps in `docs/HANDOFF.md`.
9. Never report a test as passing unless it was actually run in this session.

## Test commands

| Command | Purpose |
|---------|---------|
| `npm test` | Full static analysis suite (393 tests as of 2026-12-06). Required before every commit and deploy. |
| `npm run test:browser` | Playwright browser tests against the local `out/` build. Requires `out/` to exist. |

Run `npm test` as a minimum before every commit. Run `npm run test:browser` before Pages deployments that change shared layout files.

### Reusing results and running checks in parallel

- A passed check stays valid while its inputs are unchanged. Source checks are tied to the commit; artifact checks are tied to the artifact SHA-256 in the release `build.json`. Rerun a check only when the source, lockfile, public build settings or artifact it covered changed. Do not rebuild or rerun the browser suite only to repeat a passing result.
- Record evidence before deployment and commit documentation after the deploy commands. The deploy wrapper requires the receipt commit to equal `HEAD`, so a documentation commit between preparation and deployment forces a new artifact.
- Static tests run per file in parallel (`node --test`). Browser tests use isolated contexts, a read-only local server and mocked network, and run with 2 workers (the workspace has 2 CPUs); the release wrapper keeps one retry and still rejects skipped, failed or flaky-only results.
- Read-only live checks (route audit, live bundle checks with mocked authentication and API) may run in parallel with each other. Deploy commands stay sequential and in dependency order (API Worker, Pages upload, router), with each step verified before the next.
- Environment: use Node 22 (Node 20 fails three ESM test files). In this workspace Chromium crashes on pages with form inputs when fontconfig finds no fonts; set `FONTCONFIG_FILE` to a configuration listing NanumGothic and DejaVu fonts before browser checks. A crash there is environmental, not a site regression, when the same page also crashes against the live site.

## Simultaneous work prevention

Do not modify source files or deploy to production while the briefing or `node scripts/ai-collab/collab.mjs lock status` shows another live session actively owning this checkout. Report the conflict to the user instead. Sequential use (finish in one AI, continue in the other) needs no extra step: ownership passes automatically once the previous session has ended or has been idle for 15 minutes.

## Execution environment fallback

- Codex sandbox (Linux): Firebase Studio gives the workspace user ambient capabilities, and bubblewrap refuses to run with them ("Unexpected capabilities but not setuid"). `~/.local/bin/bwrap` clears the ambient set and runs the Nix bubblewrap (`nix-env -iA nixpkgs.bubblewrap`, persisted through `pkgs.bubblewrap` in `.idx/dev.nix`). Do not switch Codex to `danger-full-access` or bypass flags to work around sandbox errors; run `node scripts/ai-collab/collab.mjs doctor` and report.
- In the Codex `workspace-write` sandbox `.git` is read-only, so Codex cannot commit or fetch without the user's approval. Hand the commit to the user or to Claude Code, or ask for approval.
- If one AI hits a usage limit or outage mid-task, its last checkpoint and uncommitted files remain; the other AI picks them up from the session-start briefing.

# Production data safety

- Treat all existing payment records, purchases, enrollments, course progress, and certificates as permanent production data.
- Never delete, reset, seed over, rename away, or bulk overwrite these records during code changes, price changes, builds, migrations, or deployments.
- Deployments must update code only. Do not run destructive Firestore operations.
- Recovery must use existing trusted payment/purchase records as the source of truth and may only create or repair missing enrollment records.
- Preserve historical paid amounts and product IDs. New catalog prices must not rewrite old transactions.
- Before any explicitly requested data deletion, require a scoped backup and separate confirmation of the exact records.

# Cloudflare deployments

- Follow [the production release runbook](docs/release-runbook.md) for general Pages, the router, independent payment completion and prison education. Both Codex and Claude Code must resolve the live document, RSC and asset origins before considering a promotion.
- Use `audit-homepage-assets` with the actual fixed general Pages UUID to record shared asset hashes and candidate compatibility. Treat a failed result as a release blocker. Confirm the router's current bindings and the Pages canonical deployment separately.
- Use `scripts/audit-live-routes.mjs` for read-only desktop and mobile browser checks before and after a promotion. Treat checkout, authentication, advertisement and database writes as separate test-environment work. Keep prior fixed origins and asset references available through the rollback window.
- Deploy to production only when the user authorizes the deployment. Confirm the intended Worker or Pages project and the build output before running a deploy command.
- From the repository root, use `npm run cf:deploy` for the Worker configured in `wrangler.worker.toml` and `npm run cf:deploy:pages` for the Pages project `zzang1` using the verified and preserved Pages artifact. Both commands invoke `scripts/cloudflare-deploy.py`, which supplies the corresponding scoped account token to Wrangler. For another Worker, confirm its config and token scope before selecting it.
- Reuse the credentials stored in `~/.config/resetedu/cloudflare/deploy.json` across Codex sessions in the same Firebase Studio workspace. If the file is missing or either token needs rotation, have the operator run `python3 scripts/cloudflare-deploy.py register` in the Firebase Studio terminal and enter the tokens in the hidden prompts. Registration verifies active status and read access without deploying. Keep the credential directory at mode `700` and the file at mode `600`.
- Keep the retired `Edit Cloudflare Workers` token out of shell startup files and deployment settings. Use the wrapper even if an inherited `CLOUDFLARE_API_TOKEN` is present. Keep deployment tokens out of source files, project `.env` files, commits, GitHub issues and PRs, chat, logs, and workspace copies or exports.
- Never print, inspect in chat, or pass token values as command-line arguments. Keep shell tracing and Wrangler debug output disabled during authenticated operations. Report only sanitized status and exit codes.

## Release provenance and verification

- Resolve the production routes before building. Record the Pages production deployment, fixed Pages deployments served by a Worker, Worker versions receiving traffic and their percentages, and Worker version aliases separately. Check the public route and the Cloudflare deployment state.
- Start each release from the source revision or verified source snapshot for each affected production target. Use a clean branch or isolated worktree and apply only changes approved for the release. Preserve pending work in the original workspace.
- Record the source commit, branch, release tag, build command and any public build settings needed to reproduce the artifact. Use a fresh build output and record its checksum or artifact manifest. Keep credentials and secret environment files out of snapshots and release records.
- Verify the scoped source diff, build output and required regressions before deployment. Record the previous active deployment IDs, version aliases or pinned origins, plus the rollback procedure for each target. A commit recorded with a dirty-tree deployment does not identify its complete source. If the production baseline cannot be verified, investigate and document the gap before deploying.
- Production source must come from a clean, committed release checkout. The deploy wrapper rejects modified and untracked files, missing rollback IDs, and unsupported arguments. Deploy the approved target from its own release checkout.
- Prepare general Pages in a fresh checkout with `python3 scripts/cloudflare-deploy.py prepare-pages --release-dir /absolute/private/release-directory`. This runs static tests, builds a fresh `out/`, checks the approved Ads label in JS, runs browser regressions with the local Google tag fixtures configured by `RESETEDU_ADS_TEST_TAG` and `RESETEDU_ADS_TEST_DESTINATION`, rejects skipped checks, and saves a private artifact copy and build receipt. Keep the receipt and export together. Supply explicit nonsecret build settings and record their source in the release register. Keep secret environment files out of the artifact.
- Run approved general Pages deployment with `npm run cf:deploy:pages -- --release-dir /absolute/private/release-directory --rollback-id <current-pages-deployment-uuid>`. The wrapper reverifies the artifact and source commit and rejects candidates that would remove or change shared general Pages assets referenced by the live homepage. The general command rejects the dedicated prison asset prefix. A dedicated prison release requires a verified source, target-specific build and rollback plan before it can be promoted.
- Supply `--release-dir /absolute/private/release-directory --rollback-id <current-worker-version-uuid>` for approved Worker operations. The wrapper compares the current deployment with the supplied rollback ID and records before/after IDs in the release directory. Record the exact Worker name, configuration, source and verified version IDs. No deployment flags bypass baseline safety checks.
- Record each release in `docs/production-releases.md` with deployment date and time, Git commit, branch, release tag, purpose, changed files, test results, Pages project and deployment IDs, Worker names and active version IDs, rollback targets, and whether the change is serving production traffic. Update the record after checking the live host.

# Feature preservation

- Do not change or remove existing UI and functionality outside the scope the user explicitly instructed.
- Preserve all previously working features when developing new ones.
- Before starting work, verify the latest source code and the results of prior work.
- Do not delete or overwrite uncommitted work.
- Do not deploy from a stale commit or stale build output — always build fresh from the latest source.
- When changing shared layout files, preserve auth menus, analytics tracking, and all other existing features.
- The Naver and Google Ads conversion tracking code and the site header are designated critical protected features.
- Run the full regression test suite (`npm test`) before every production deployment.
- If any critical feature test fails, do not deploy to production.
- After each deployment, verify that key features are working on the live production domain.
- If a feature needs to change for a specific reason, explain the reason and expected impact before modifying it.
- Do not report a feature as working unless it has been verified.

## Source integrity

As of 2026-12-04 commit `0971a35`, the entire production feature set is committed to Git HEAD. The working tree is clean (`git status` shows no changes). All future work must maintain this alignment:

- **Before any build or deploy**, run `git status`. If the working tree is not clean, commit or stash changes first.
- **Before writing new code**, confirm the feature does not already exist in source. Many features (reviews, counseling, prison education, columns, daily reflection, family education, etc.) are already committed.
- **Do not deploy from a dirty tree**. The deploy script enforces a clean-tree check; use `git commit` to record changes before building.
- Untracked files referenced by committed code are a build risk. Any CSS or component file imported by a committed source file must itself be committed.
- When a production build is made from an isolated worktree or git snapshot, uncommitted working-tree changes are silently excluded. Confirm the committed state matches the intended release before deploying from a snapshot.

## Worker source alignment

The API Worker (`worker.js` → `reset-edu-kakao-auth`) and routing Worker (`releases/home-cards/worker.js` → `resetedu-home-card-release`) must be deployed from committed source:

- After committing new Worker source, record the new active Worker version ID in `docs/production-releases.md`.
- When checking production alignment, compare the current active Worker version's commit hash (visible in the Cloudflare dashboard `deployment_trigger.metadata.commit_hash`) against `git rev-parse HEAD`.
- If they differ, the Worker was deployed from a stale or dirty tree. Redeploy from the current HEAD commit.
- Use `npm run cf:deploy` for the API Worker and the authorized deploy wrapper for the routing Worker.

## Uncommitted changes and deployment

- Always check `git status` before building for production. If header components, layout files, or CSS are modified but not staged, verify whether those changes should be included in the release before proceeding.
- Untracked files referenced by committed code are a build risk. Any CSS or component file imported by a committed source file must itself be committed.
- When a production build is made from an isolated worktree or git snapshot, uncommitted working-tree changes are silently excluded. Confirm the committed state matches the intended release before deploying from a snapshot.

## Pre-deployment checklist

Before every production deployment:
1. Confirm the current git branch and HEAD commit.
2. Check for uncommitted changes that belong in the release (`git status`, `git diff HEAD`).
3. Stage and commit all intended changes with a clear message.
4. Run `npm test` — stop if any test fails.
5. **For Pages builds**: verify `.env.local` contains `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL=8QAaCN7_lMUdENTr1slE`. The `next.config.ts` will throw a build error if this is missing or wrong during a production build. The deploy script will also reject any bundle that does not contain this label.
6. Run a fresh build (`npm run build`) from the committed source.
7. Confirm the Pages build output (`out/`) matches the commit.
8. Deploy only the target that actually changed (do not redeploy unrelated Workers or Pages projects).
9. After deployment, check the live domain and confirm key features are visible and functional.
10. Record the release in `docs/production-releases.md`.

## Google Ads conversion label protection

The conversion label `8QAaCN7_lMUdENTr1slE` is protected at three layers:

1. **Build-time (`next.config.ts`)**: Throws an error if `NODE_ENV=production` and the label is missing or incorrect. This blocks `npm run build` immediately.
2. **Bundle verification (`scripts/cloudflare-deploy.py verify_ads_bundle`)**: Checks that the label string is present in the compiled JS bundle before saving the release artifact.
3. **Deploy-time (`scripts/cloudflare-deploy.py verify_pages_artifact`)**: Re-verifies the bundle before uploading to Cloudflare Pages.
4. **Static test (`npm test`)**: The `google-ads-conversion-regression.test.mjs` suite verifies that all three guards exist in source.

If any layer fails, stop and do not deploy.
