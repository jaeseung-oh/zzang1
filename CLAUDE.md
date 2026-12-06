@AGENTS.md

# Claude Code specific

- The common rules are in AGENTS.md (shared with Codex, which loads it natively). Edit shared rules there, not here, so both AIs pick them up in their next session.
- Hooks in `.claude/settings.json` run `scripts/ai-collab/collab.mjs` (status briefing, ownership, checkpoints, command guard). Personal permissions stay in `.claude/settings.local.json`.
- For Codex help, prefer `node scripts/ai-collab/collab.mjs delegate --to codex ...` (limits and logging apply). The `codex:rescue` skill and `/codex:review` from the official codex-plugin-cc plugin are also available. Do not enable the plugin's stop-time review gate without the user asking: it calls Codex on every stop.
