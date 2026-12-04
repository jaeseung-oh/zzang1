# Production data safety

- Treat all existing payment records, purchases, enrollments, course progress, and certificates as permanent production data.
- Never delete, reset, seed over, rename away, or bulk overwrite these records during code changes, price changes, builds, migrations, or deployments.
- Deployments must update code only. Do not run destructive Firestore operations.
- Recovery must use existing trusted payment/purchase records as the source of truth and may only create or repair missing enrollment records.
- Preserve historical paid amounts and product IDs. New catalog prices must not rewrite old transactions.
- Before any explicitly requested data deletion, require a scoped backup and separate confirmation of the exact records.

# Cloudflare deployments

- Deploy to production only when the user authorizes the deployment. Confirm the intended Worker or Pages project and the build output before running a deploy command.
- From the repository root, use `npm run cf:deploy` for the Worker configured in `wrangler.worker.toml` and `npm run cf:deploy:pages` for the Pages project `zzang1` using the existing `out` build output. Both commands invoke `scripts/cloudflare-deploy.py`, which supplies the corresponding scoped account token to Wrangler. For another Worker, confirm its config and token scope before selecting it.
- Reuse the credentials stored in `~/.config/resetedu/cloudflare/deploy.json` across Codex sessions in the same Firebase Studio workspace. If the file is missing or either token needs rotation, have the operator run `python3 scripts/cloudflare-deploy.py register` in the Firebase Studio terminal and enter the tokens in the hidden prompts. Registration verifies active status and read access without deploying. Keep the credential directory at mode `700` and the file at mode `600`.
- Keep the retired `Edit Cloudflare Workers` token out of shell startup files and deployment settings. Use the wrapper even if an inherited `CLOUDFLARE_API_TOKEN` is present. Keep deployment tokens out of source files, project `.env` files, commits, GitHub issues and PRs, chat, logs, and workspace copies or exports.
- Never print, inspect in chat, or pass token values as command-line arguments. Keep shell tracing and Wrangler debug output disabled during authenticated operations. Report only sanitized status and exit codes.

## Release provenance and verification

- Resolve the production routes before building. Record the Pages production deployment, fixed Pages deployments served by a Worker, Worker versions receiving traffic and their percentages, and Worker version aliases separately. Check the public route and the Cloudflare deployment state.
- Start each release from the source revision or verified source snapshot for each affected production target. Use a clean branch or isolated worktree and apply only changes approved for the release. Preserve pending work in the original workspace.
- Record the source commit, branch, release tag, build command and any public build settings needed to reproduce the artifact. Use a fresh build output and record its checksum or artifact manifest. Keep credentials and secret environment files out of snapshots and release records.
- Verify the scoped source diff, build output and required regressions before deployment. Record the previous active deployment IDs, version aliases or pinned origins, plus the rollback procedure for each target. A commit recorded with a dirty-tree deployment does not identify its complete source. If the production baseline cannot be verified, investigate and document the gap before deploying.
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
5. Run a fresh build (`npm run build`) from the committed source.
6. Confirm the Pages build output (`out/`) matches the commit.
7. Deploy only the target that actually changed (do not redeploy unrelated Workers or Pages projects).
8. After deployment, check the live domain and confirm key features are visible and functional.
9. Record the release in `docs/production-releases.md`.
