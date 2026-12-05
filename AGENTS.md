# Cross-AI collaboration rules

This project is developed using both Claude Code and OpenAI Codex across different sessions. Both AI assistants must follow all rules in this file equally.

## Session start mandatory checklist

Before any work begins:
1. Read this file (AGENTS.md) in full.
2. Read `docs/SESSION_LOCK.md` — if locked by another session, report to the user and do NOT modify source files or deploy without explicit approval.
3. Read `docs/HANDOFF.md` to understand what the previous session did and what remains. If the previous session left incomplete work, read the incomplete state before writing any new code.
4. Read `docs/ARCHITECTURE.md` to understand the system before modifying it.
5. Run `git status` and `git log --oneline -10` to confirm current branch, HEAD commit, and uncommitted changes.
6. Run `git fetch origin && git status -sb` to determine whether local commits are ahead of or behind the remote. Report the ahead/behind count. Do NOT push without explicit user approval.
7. Identify uncommitted working-tree changes and do NOT discard, overwrite, or reset them without explicit user approval.
8. Confirm the exact scope of the user's current request before writing any code.
9. Identify which protected features (see below) might be affected by the requested change.
10. Acquire the session lock: update `docs/SESSION_LOCK.md` to record the current AI, start time, and task. Commit the lock file before making any source code changes.

Do not auto-merge remote changes with local uncommitted work. If a conflict exists, report it to the user.

## Remote sync policy

- Run `git fetch origin` at session start and report the ahead/behind status.
- **Never push to the remote without explicit user approval.** Confirm the user's intent before every `git push`.
- If local is ahead by commits that include source sync or deployment changes, record the gap in the session report and remind the user to approve a push.
- If local is behind (remote has commits not in local), do NOT auto-merge. Report the state to the user and wait for instructions.
- Treat GitHub as the source of truth for collaboration with other sessions; keeping it in sync prevents divergence.

## Session lock protocol

The lock file `docs/SESSION_LOCK.md` records which AI session is currently active.

- **On session start**: Update the "현재 상태" line to "잠금 중 — [AI name] / [UTC datetime] / [task summary]" and commit.
- **On session end**: Revert to "잠금 없음 (UNLOCKED)", update `docs/HANDOFF.md`, and commit both.
- **If lock is stale** (session ended without cleanup): The user may delete or overwrite the lock. The new session must check `docs/HANDOFF.md` for incomplete work before proceeding.
- The lock is a social convention, not a filesystem mutex. It cannot prevent true simultaneous access. The user must not run two AI sessions on the same workspace simultaneously.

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
5. Release the session lock: update `docs/SESSION_LOCK.md` to "잠금 없음 (UNLOCKED)".
6. Commit with a clear message. Do not bundle unrelated changes in one commit.
7. Report the commit hash and test result to the user.
8. If the session ends before work is complete, record the incomplete state and next steps in `docs/HANDOFF.md`.
9. Never report a test as passing unless it was actually run in this session.

## Test commands

| Command | Purpose |
|---------|---------|
| `npm test` | Full static analysis suite (345 tests as of 2026-12-05). Required before every commit and deploy. |
| `npm run test:browser` | Playwright browser tests against the local `out/` build. Requires `out/` to exist. |

Run `npm test` as a minimum before every commit. Run `npm run test:browser` before Pages deployments that change shared layout files.

## Simultaneous work prevention

Do not modify source files or deploy to production if `docs/HANDOFF.md` indicates another AI session is currently active. Report the conflict to the user instead.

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
