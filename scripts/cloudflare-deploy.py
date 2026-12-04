"""Register local Cloudflare credentials and run Wrangler with one scoped token."""

import argparse
import getpass
import glob
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener
import warnings


ACCOUNT_ID = "a8a5d37923aeb45cea42b1dd901fb402"
REPO = Path(__file__).resolve().parent.parent
DIRECTORY = Path.home() / ".config" / "resetedu" / "cloudflare"
CREDENTIALS = DIRECTORY / "deploy.json"
TOKEN_PATTERN = re.compile(r"[A-Za-z0-9_-]+")


class RegistrationError(Exception):
    pass


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def register(account, worker, project):
    if not re.fullmatch(r"[a-fA-F0-9]{32}", account):
        raise RegistrationError("Cloudflare 계정 ID 형식을 확인하세요.")
    opener = build_opener(ProxyHandler({}), NoRedirect())
    base = f"https://api.cloudflare.com/client/v4/accounts/{account}"

    def get(token, path, label):
        request = Request(base + path, headers={"Authorization": "Bearer " + token})
        try:
            with opener.open(request, timeout=15) as response:
                data = json.load(response)
        except HTTPError as error:
            raise RegistrationError(f"{label} 실패 (HTTP {error.code}).") from None
        if data.get("success") is not True:
            raise RegistrationError(f"{label} 실패.")
        return data.get("result")

    paths = {
        "workers": f"/workers/scripts/{quote(worker, safe='')}/deployments",
        "pages": f"/pages/projects/{quote(project, safe='')}",
    }
    credentials = {"account_id": account}
    warnings.simplefilter("error", getpass.GetPassWarning)
    with open("/dev/tty", "w") as terminal:
        for kind, path in paths.items():
            token = getpass.getpass(f"{kind} 토큰: ", stream=terminal).strip()
            if not TOKEN_PATTERN.fullmatch(token):
                raise RegistrationError("토큰 원문 형식을 확인하세요.")
            if token == credentials.get("workers"):
                raise RegistrationError("Pages용으로 발급한 별도 토큰을 입력하세요.")
            result = get(token, "/tokens/verify", f"{kind} 인증")
            if not isinstance(result, dict) or result.get("status") != "active":
                raise RegistrationError(f"{kind} 토큰이 활성 상태가 아닙니다.")
            get(token, path, f"{kind} 리소스 조회")
            credentials[kind] = token
            print(f"{kind} 토큰 활성 상태 및 리소스 조회 권한 확인.", flush=True)

    os.umask(0o077)
    DIRECTORY.mkdir(mode=0o700, parents=True, exist_ok=True)
    if DIRECTORY.is_symlink() or DIRECTORY.stat().st_uid != os.getuid():
        raise RegistrationError("자격 증명 저장 디렉터리의 소유권을 확인하세요.")
    DIRECTORY.chmod(0o700)
    with tempfile.NamedTemporaryFile(mode="w", dir=DIRECTORY, delete=False) as file:
        pending = Path(file.name)
        try:
            json.dump(credentials, file)
            file.close()
            os.replace(pending, CREDENTIALS)
        finally:
            pending.unlink(missing_ok=True)
    print("두 토큰을 저장했습니다. 운영 배포는 실행하지 않았습니다.")


def run_pre_deploy_checks(kind, skip_checks=False):
    """배포 전 필수 검증을 실행한다. skip_checks=True이면 경고만 출력하고 계속 진행한다."""
    if skip_checks:
        print("[경고] --skip-checks 플래그로 사전 검증을 건너뜁니다. 긴급 배포 시에만 사용하세요.")
        return

    # 1. 테스트 실행
    print("사전 검증: npm test 실행 중...")
    node = subprocess.run(
        ["node", "--test", *glob.glob(str(REPO / "test" / "*.mjs"))],
        cwd=REPO,
        capture_output=True,
        text=True,
    )
    if node.returncode != 0:
        # 실패한 테스트 행만 추출하여 출력
        failed = [line for line in node.stdout.splitlines() if "not ok" in line or "fail" in line.lower()]
        summary = "\n".join(failed[:10]) if failed else node.stderr[:500]
        raise RegistrationError(
            f"테스트 실패 — 배포를 중단합니다.\n{summary}\n"
            "모든 테스트가 통과한 후 배포를 다시 시도하세요."
        )
    # 테스트 결과 요약 출력
    for line in node.stdout.splitlines():
        if line.startswith("# "):
            print(" ", line)

    # 2. Pages 배포 시: out/ 빌드 최신성 및 필수 환경변수 감사
    if kind == "pages":
        out_dir = REPO / "out"
        if not out_dir.is_dir():
            raise RegistrationError(
                "out/ 디렉터리가 없습니다. 'npm run build'를 먼저 실행하세요."
            )
        index_html = out_dir / "index.html"
        if not index_html.is_file():
            raise RegistrationError(
                "out/index.html이 없습니다. 'npm run build'를 먼저 실행하세요."
            )

        # Google Ads 전환 레이블 감사
        chunks_dir = out_dir / "_next" / "static" / "chunks"
        empty_label = False
        label_set = False
        if chunks_dir.is_dir():
            for chunk_path in chunks_dir.glob("*.js"):
                try:
                    content = chunk_path.read_text(encoding="utf-8", errors="ignore")
                    if "GOOGLE_ADS_PURCHASE_CONVERSION_LABEL||" in content:
                        empty_label = True
                    if re.search(r'GOOGLE_ADS_PURCHASE_CONVERSION_LABEL\|+"[^"]{3,}', content):
                        label_set = True
                except OSError:
                    pass

        if empty_label and not label_set:
            print(
                "\n" + "=" * 70 + "\n"
                "[경고] NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL 미설정\n"
                "  이 빌드에서 Google Ads 구매 전환 이벤트가 발송되지 않습니다.\n"
                "  Cloudflare Pages 환경 변수에 전환 레이블을 설정하고\n"
                "  재빌드 후 배포하는 것을 권장합니다.\n"
                "  인증정보 및 레이블 값은 Google Ads 계정에서 확인하세요.\n"
                "  계속 배포하려면 엔터를 누르세요. 중단하려면 Ctrl+C를 누르세요.\n"
                + "=" * 70
            )
            try:
                input()
            except (EOFError, KeyboardInterrupt):
                raise RegistrationError("사용자가 배포를 취소했습니다.")

    print("사전 검증 완료.")


def deploy(kind, args, config=None, preview_alias=None, promote_version=None, skip_checks=False):
    run_pre_deploy_checks(kind, skip_checks=skip_checks)
    if CREDENTIALS.is_symlink() or not CREDENTIALS.is_file():
        raise RegistrationError("먼저 python3 scripts/cloudflare-deploy.py register 를 실행하세요.")
    info = CREDENTIALS.stat()
    if info.st_uid != os.getuid() or stat.S_IMODE(info.st_mode) != 0o600:
        raise RegistrationError("자격 증명 파일의 소유권과 권한 600을 확인하세요.")
    credentials = json.loads(CREDENTIALS.read_text())
    token = credentials[kind]
    account = credentials["account_id"]
    if not TOKEN_PATTERN.fullmatch(token) or not re.fullmatch(r"[a-fA-F0-9]{32}", account):
        raise RegistrationError("저장된 자격 증명 형식을 확인하세요.")
    wrangler = REPO / "node_modules" / ".bin" / "wrangler"
    if not wrangler.is_file():
        raise RegistrationError("프로젝트의 Wrangler 의존성을 먼저 설치하세요.")
    commands = {
        "workers": ["deploy", "--config", config or "wrangler.worker.toml"],
        "pages": ["pages", "deploy", "out", "--project-name", "zzang1"],
    }
    if preview_alias:
        commands["workers"] = [
            "versions", "upload", "--config", config or "wrangler.worker.toml",
            "--preview-alias", preview_alias,
        ]
    if promote_version:
        if not re.fullmatch(r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}", promote_version):
            raise RegistrationError("배포할 Worker 버전 ID를 확인하세요.")
        commands["workers"] = [
            "versions", "deploy", promote_version + "@100%",
            "--config", config or "wrangler.worker.toml", "--yes",
        ]
    env = os.environ.copy()
    for name in ("CLOUDFLARE_API_KEY", "CLOUDFLARE_EMAIL", "CLOUDFLARE_API_BASE_URL"):
        env.pop(name, None)
    env.update(
        CLOUDFLARE_API_TOKEN=token,
        CLOUDFLARE_ACCOUNT_ID=account,
        WRANGLER_LOG="error",
        WRANGLER_LOG_SANITIZE="true",
    )
    with tempfile.TemporaryDirectory() as directory:
        log = Path(directory) / "wrangler.log"
        log.symlink_to("/dev/null")
        env["WRANGLER_LOG_PATH"] = str(log)
        result = subprocess.run(
            [str(wrangler), *commands[kind], *args],
            cwd=REPO,
            env=env,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    if result.returncode:
        raise RegistrationError(f"{kind} Wrangler 명령 실패 (종료 코드 {result.returncode}).")
    print(f"{kind} Wrangler 명령 완료.")


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest="command", required=True)
    registration = commands.add_parser("register")
    registration.add_argument("--account", default=ACCOUNT_ID)
    registration.add_argument("--worker", default="reset-edu-kakao-auth")
    registration.add_argument("--project", default="zzang1")
    for sub in ("workers", "pages"):
        p = commands.add_parser(sub)
        p.add_argument(
            "--skip-checks",
            action="store_true",
            help="테스트 및 환경변수 검사를 건너뜁니다 (긴급 배포 전용)",
        )
    workers = commands.choices["workers"]
    workers.add_argument("--config")
    worker_action = workers.add_mutually_exclusive_group()
    worker_action.add_argument("--preview-alias", help="Upload a Worker version without promoting its traffic")
    worker_action.add_argument("--promote-version", help="Promote an uploaded Worker version without changing triggers")
    options, extra = parser.parse_known_args()
    if options.command == "register":
        if extra:
            parser.error("지원하지 않는 등록 옵션입니다.")
        register(options.account, options.worker, options.project)
    else:
        deploy(
            options.command, extra,
            getattr(options, "config", None),
            getattr(options, "preview_alias", None),
            getattr(options, "promote_version", None),
            getattr(options, "skip_checks", False),
        )


if __name__ == "__main__":
    try:
        main()
    except RegistrationError as error:
        sys.exit(str(error))
    except (Exception, KeyboardInterrupt):
        sys.exit("Cloudflare 작업을 완료하지 못했습니다. 인증 정보와 오류 상세는 출력하지 않았습니다.")
