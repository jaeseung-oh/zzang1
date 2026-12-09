# 작업 환경 이전 안내 (파이어베이스 스튜디오 종료 대비)

작성: 2026-12-09, Claude Code

파이어베이스 스튜디오는 **코딩 작업 공간**일 뿐입니다. 홈페이지 운영에 쓰는 서비스는 스튜디오가 없어져도 그대로 남습니다.

| 서비스 | 하는 일 | 스튜디오 종료 후 |
|---|---|---|
| Firebase 인증·Firestore | 회원 계정, 결제·수강·수료 기록 | 그대로 운영 |
| Cloudflare Pages·Worker | 홈페이지, 결제·로그인 서버, 라우터 | 그대로 운영 |
| Supabase | 결제·광고 유입 장부 | 그대로 운영 |
| GitHub (`jaeseung-oh/zzang1` 저장소) | 모든 소스 코드와 기록 문서 | 그대로 유지 |
| **파이어베이스 스튜디오 작업 공간** | 코드 수정·빌드·배포를 하는 컴퓨터 | **사라짐 → 옮겨야 함** |

## 1. 작업 공간에만 있는 것 (종료 전에 챙길 것)

| 항목 | 위치 | 성격 | 옮기는 방법 |
|---|---|---|---|
| 빌드 설정 | 작업 폴더의 `.env.local` | 공개 설정값 24개(사이트 코드에 그대로 들어가는 값). 비밀 키 없음 | 파일을 개인 저장소(비공개 드라이브 등)에 복사. GitHub에는 올리지 않음 |
| Cloudflare 배포 키 | `~/.config/resetedu/cloudflare/deploy.json` | **비밀 키** | 파일을 복사하지 말고 새 컴퓨터에서 `python3 scripts/cloudflare-deploy.py register`로 다시 등록. 키를 잃어버리면 Cloudflare 대시보드에서 새로 발급 |
| 배포 기록 | `/home/user/resetedu-releases/` (배포 전후 버전 기록) | 비밀 없음 | 폴더째 압축해서 보관. 되돌리기 번호는 `docs/production-releases.md`에도 남아 있음 |
| 키워드 진단 CSV | `docs/RESET_962개_키워드_랜딩페이지_진단.csv` | 사장님 자료 | 원본 보관 |
| 작업 기억·상태 | `.ai-collab/`, `~/.claude/` | 다시 만들어짐 | 옮기지 않아도 됨 |

## 2. 새 작업 환경 준비 (권장: 사장님 PC에 Claude Code 설치)

1. 설치: Git, Node.js 22, Python 3, Claude Code(`npm install -g @anthropic-ai/claude-code`). 선택: Codex CLI.
2. 코드 받기: `git clone https://github.com/jaeseung-oh/zzang1.git` 후 폴더로 이동.
3. `.env.local`을 1번에서 보관한 파일로 다시 넣기.
4. `npm ci`
5. 배포 키 등록: `python3 scripts/cloudflare-deploy.py register` (키는 숨김 입력 창에 직접 입력. 채팅에 붙여넣지 않기)
6. 브라우저 검사 준비: `npx playwright install chromium`
7. 확인:
   - `npm test` → 전부 통과해야 함
   - `node scripts/ai-collab/collab.mjs doctor`
   - `python3 scripts/cloudflare-deploy.py worker-versions --config releases/home-cards/wrangler.toml` (읽기 전용, 운영 라우터 버전이 보이면 배포 키 정상)
8. 처음 한 번은 미리보기 배포(`npm run cf:deploy:pages -- --preview ...`)로 배포 경로가 동작하는지 확인한 뒤 운영 배포.

Windows라면 WSL(Ubuntu)에서 진행하는 것이 가장 덜 번거롭습니다. 배포 스크립트가 리눅스 기준으로 작성되어 있습니다.

## 3. 스튜디오에만 해당했던 설정 (새 환경에서는 불필요)

- `.idx/dev.nix`, `~/.local/bin/bwrap` (Codex 샌드박스 우회): 일반 PC에서는 필요 없음.
- 브라우저 검사용 글꼴 설정(`FONTCONFIG_FILE`): 한글 글꼴이 설치된 PC에서는 필요 없음.

## 4. 이전 완료 확인 목록

- [ ] `.env.local` 보관본 있음
- [ ] 새 환경에서 `npm test` 통과
- [ ] 새 환경에서 배포 키 등록 및 읽기 전용 조회 성공
- [ ] 미리보기 배포 1회 성공
- [ ] `/home/user/resetedu-releases` 보관본 있음
- [ ] 키워드 CSV 원본 보관
