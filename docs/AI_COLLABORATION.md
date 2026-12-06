# Codex · Claude Code 자동 협업 환경

사용자는 어느 AI에든 원하는 작업만 지시하면 된다. 공통 규칙, 이전 작업 상태, 작업 트리 소유권, 체크포인트, 상호 위임은 아래 구성이 자동으로 처리한다.

## 구성 요소

| 파일 | 역할 |
|---|---|
| `AGENTS.md` | 두 AI의 공통 규칙. Codex는 자동으로 읽고, Claude Code는 `CLAUDE.md`의 `@AGENTS.md`로 읽는다. 규칙은 여기서만 고친다. |
| `CLAUDE.md` | `@AGENTS.md` 참조와 Claude 전용 메모(플러그인 사용법). |
| `.claude/settings.json` | Claude Code Hook: SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, PostToolUseFailure, Stop, SessionEnd. 개인 권한은 `.claude/settings.local.json`(커밋 안 함). |
| `.codex/hooks.json` | Codex Hook: SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, Stop. |
| `scripts/ai-collab/collab.mjs` | 두 AI의 Hook이 호출하는 공통 실행 스크립트이자 사람이 쓰는 명령. 외부 의존성 없음. |
| `scripts/ai-collab/config.json` | 유휴 인계 시간, 위임 횟수·시간 제한 등 한도. |
| `scripts/ai-collab/bwrap-wrapper.py`, `install-bwrap.sh` | Codex 샌드박스(bubblewrap) 복구. |
| `.ai-collab/` (작업 트리별, gitignore) | 소유권 잠금, 체크포인트, 최근 요청(개인정보·토큰 제거, 1,200자 이내), 위임 기록과 결과. GitHub에 올라가지 않는다. |
| `docs/HANDOFF.md`, `docs/SESSION_LOCK.md` | 커밋되는 인수인계와 세션 이력. 세션 시작 요약에 HANDOFF 최신 항목이 자동 포함된다. |

## 자동으로 일어나는 일

1. **세션 시작**: `git fetch` 후, 로컬에 미푸시 커밋이 없고 다른 세션이 작업 중이 아니며 원격 변경과 겹치는 미커밋 파일이 없을 때만 fast-forward한다. 이어서 소유권, 브랜치·HEAD·ahead/behind, 미커밋 파일, 다른 AI의 마지막 체크포인트, 최근 사용자 요청, 최근 위임, HANDOFF 최신 항목을 AI에게 전달한다.
2. **사용자 요청마다**: 요청 요약을 개인정보와 토큰을 지운 뒤 로컬에 기록한다. 다른 세션이 작업 중이면 "읽기·분석만" 안내를 붙인다.
3. **수정 직전**: 첫 수정에서 소유권을 자동으로 가져온다. 다른 세션이 15분 안에 활동 중이면 수정을 막는다. 이전 세션이 남긴 미커밋 변경이 있으면 첫 수정을 한 번 멈추고 `git diff`로 확인하게 한 뒤 인계한다. `git reset --hard`, 강제 push, `git clean -f`, 인증정보 출력 같은 위험 명령은 항상 막는다.
4. **수정·명령 후**: 체크포인트를 남긴다(1분 간격). 빌드나 테스트가 3회 연속 실패하거나 샌드박스·사용량 제한 오류가 나면 다른 AI에게 위임하는 방법을 안내한다.
5. **턴 종료 / 세션 종료**: 체크포인트를 남긴다. Claude Code는 종료 시 소유권을 반납한다. Codex는 프로세스가 끝나면 반납한 것으로 본다.
6. **비정상 종료**: 사용량 제한, 강제 종료, 터미널 닫힘 등으로 끝나면, 다음 세션이 "작업 도중 비정상 종료"와 마지막 단계, 미커밋 파일을 보고 이어서 작업한다.

## 사람이 쓰는 명령

```bash
node scripts/ai-collab/collab.mjs status        # 지금 상태 (일반 터미널에서도 사용 가능)
node scripts/ai-collab/collab.mjs doctor        # 설치·로그인·샌드박스·Hook·신뢰 상태 점검
node scripts/ai-collab/collab.mjs lock status
node scripts/ai-collab/collab.mjs lock takeover --yes   # 사용자만: 살아 있는 세션의 소유권을 강제로 넘길 때
node scripts/ai-collab/collab.mjs worktree add <이름>   # 병렬 작업용 ../jaeseung-try-2.worktrees/<이름>, 브랜치 collab/<이름>  (생성 후 그 폴더에서 npm ci)
node scripts/ai-collab/collab.mjs delegate --to codex|claude --mode analyze|review|implement "<작업>"
```

AI 화면 안에서는 앞에 `!`를 붙여 실행한다(예: `! node scripts/ai-collab/collab.mjs lock takeover --yes`).

## 상호 위임

- Claude Code → Codex: `delegate --to codex`(`codex exec`, analyze·review는 `-s read-only`, implement는 `-s workspace-write`). 공식 플러그인 `codex@openai-codex`의 `codex:rescue`, `/codex:review`도 사용할 수 있다.
- Codex → Claude Code: `delegate --to claude`(`claude -p`, analyze·review는 편집 도구 없이, implement는 `acceptEdits`). push, 배포, wrangler, reset·clean 명령은 금지 목록으로 넘긴다.
- 한도: 깊이 1(위임받은 AI는 다시 위임할 수 없음), 호출한 AI 기준 6시간 4회·하루 12회, 동시 1건, 시간 제한 15분(analyze·review)·30분(implement), 일시 장애만 1회 재시도, 사용량 제한은 재시도하지 않음.
- 위임받은 AI는 커밋, push, 배포, 잠금 변경을 할 수 없다. 호출한 AI가 `git diff`를 검토하고 테스트를 다시 돌린 뒤 커밋한다. 운영 배포는 사용자가 작업 중인 AI 한 곳에서만 한다.

## 최초 1회 사용자 조치

- **Codex Hook 신뢰**: Codex는 저장소의 Hook을 사용자가 검토하고 신뢰해야 실행한다. Codex를 이 폴더에서 열고 `/hooks`로 `.codex/hooks.json`의 5개 Hook을 확인한 뒤 신뢰한다. Hook 명령 문자열이 바뀌면 다시 승인해야 한다(스크립트 내용 변경은 해당 없음). 승인 전에는 Codex가 `AGENTS.md` 지시에 따라 `collab.mjs status`를 직접 실행해 상태를 확인하지만, 수정 차단과 자동 체크포인트는 동작하지 않는다.
- **작업환경 재생성 후**: `.idx/dev.nix`에 `pkgs.bubblewrap`을 넣어 두었다. 홈 디렉터리 래퍼가 사라졌으면 `sh scripts/ai-collab/install-bwrap.sh`를 실행한다.

## bubblewrap 오류의 원인과 복구 (2026-12-06)

- 증상: Codex `workspace-write` 샌드박스에서 셸 명령이 `filesystem-restricted execution requires bubblewrap` 또는 `bwrap: Unexpected capabilities but not setuid, old file caps config?`로 실패했다.
- 원인 1: 작업환경에 `bwrap`이 설치돼 있지 않았다.
- 원인 2: Firebase Studio는 작업 사용자 프로세스에 ambient capability(`CapAmb 0x800000c0`: setgid, setuid, setfcap)를 준다. bubblewrap 0.8은 setuid가 아닌데 capability를 가진 상태를 위험한 설정으로 보고 실행을 거부한다. 사용자 네임스페이스 자체는 정상이다.
- 조치: `nix-env -iA nixpkgs.bubblewrap`(관리자 권한 불필요)로 설치하고, `~/.local/bin/bwrap` 래퍼가 ambient capability만 비운 뒤 원래 bubblewrap을 실행하게 했다. 권한을 줄이기만 하고 늘리지 않는다. 샌드박스를 끄거나 `danger-full-access`로 바꾸지 않았다.
- 결과: `codex sandbox -P :workspace`에서 작업 트리 쓰기는 되고, 작업 트리 밖(`~`)과 `.git`은 읽기 전용이다. `codex exec -s workspace-write`의 셸 실행이 정상이다.
- 같이 고친 Codex 설정 문제: `~/.codex/rules/default.rules`에 디스크 부족 등으로 잘린 승인 규칙 4줄이 있어 `codex exec`가 시작하지 못했다. 백업은 `default.rules.bak-20261206`이다. 잘린 줄만 지웠으며, 지워진 것은 자동 승인 규칙이라 Codex가 그 명령을 다시 물어볼 뿐이다. `~/.codex/config.toml`에서 `model`과 `model_reasoning_effort`가 `[sandbox_workspace_write]` 아래에 있어 무시되던 것을 최상위로 옮겼다. 백업은 `config.toml.bak-20261206`이다.
- 남은 제약: Codex 샌드박스에서는 `.git`이 읽기 전용이라 Codex가 커밋·fetch하려면 사용자 승인이 필요하다(`approval_policy = "never"`이면 불가). 샌드박스 안에서는 다른 프로세스가 보이지 않으므로, Codex 셸에서 실행한 `collab.mjs status`는 상대 세션의 생존을 최근 활동 시각으로만 판단한다.
