"""Register local Cloudflare credentials and run Wrangler with one scoped token."""

import argparse
import getpass
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import shutil
import subprocess
import sys
import tempfile
import tomllib
from urllib.error import HTTPError
from urllib.parse import quote, urlencode
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener
import warnings
from datetime import datetime, timezone
from html.parser import HTMLParser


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


API_BASE = "https://api.cloudflare.com/client/v4"
TOKEN_KINDS = ("workers", "pages")


def describe_token_input(token):
    """Explain a malformed token without revealing any of its characters."""
    if token.lower().startswith("bearer "):
        return "앞의 'Bearer '를 빼고 토큰 원문만 입력하세요."
    if token[:1] in "\"'" or token[-1:] in "\"'":
        return "따옴표 없이 토큰 원문만 입력하세요."
    if any(character.isspace() for character in token):
        return "토큰 중간에 공백이나 줄바꿈이 들어갔습니다. 한 줄로 다시 복사해 입력하세요."
    if not token:
        return "입력된 토큰이 없습니다."
    return f"토큰에 허용되지 않는 문자가 있습니다(입력 길이 {len(token)}자). 토큰 원문만 다시 복사하세요."


def cloudflare_get(opener, url, token):
    """Return (HTTP status, parsed body or None). Never includes the token in any result."""
    request = Request(url, headers={"Authorization": "Bearer " + token})
    try:
        with opener.open(request, timeout=15) as response:
            return response.status, json.load(response)
    except HTTPError as error:
        try:
            body = json.load(error)
        except (ValueError, OSError):
            body = None
        return error.code, body
    except (OSError, ValueError):
        return None, None


def error_codes(body):
    if not isinstance(body, dict):
        return ""
    codes = [str(item.get("code")) for item in body.get("errors") or [] if isinstance(item, dict)]
    return f", Cloudflare 오류 코드 {'/'.join(codes)}" if codes else ""


def verify_token(opener, account, token, kind):
    """Verify an account-owned token first, then a user-owned token (My Profile > API Tokens)."""
    attempts = (
        ("계정 API 토큰", f"{API_BASE}/accounts/{account}/tokens/verify"),
        ("사용자 API 토큰", f"{API_BASE}/user/tokens/verify"),
    )
    failures = []
    for token_type, url in attempts:
        status, body = cloudflare_get(opener, url, token)
        if status == 200 and isinstance(body, dict) and body.get("success") is True:
            result = body.get("result")
            if not isinstance(result, dict) or result.get("status") != "active":
                raise RegistrationError(f"{kind} 토큰({token_type})이 활성 상태가 아닙니다. 대시보드에서 상태를 확인하세요.")
            return token_type
        failures.append(f"{token_type} 검증 HTTP {status if status is not None else '연결 실패'}{error_codes(body)}")
        if status is None:
            break
    raise RegistrationError(
        f"{kind} 토큰 인증 실패 ({'; '.join(failures)}). "
        "Roll 직후 새로 표시된 값을 전부 복사했는지, Roll 전의 값을 넣지 않았는지 확인하세요."
    )


def read_stored_credentials(account):
    if CREDENTIALS.is_symlink() or not CREDENTIALS.is_file():
        raise RegistrationError("저장된 토큰이 없습니다. --only 없이 두 토큰을 모두 등록하세요.")
    info = CREDENTIALS.stat()
    if info.st_uid != os.getuid() or stat.S_IMODE(info.st_mode) != 0o600:
        raise RegistrationError("자격 증명 파일의 소유권과 권한 600을 확인하세요.")
    try:
        stored = json.loads(CREDENTIALS.read_text())
    except ValueError:
        raise RegistrationError("저장된 자격 증명 파일을 읽을 수 없습니다. --only 없이 다시 등록하세요.") from None
    if not isinstance(stored, dict) or stored.get("account_id") != account:
        raise RegistrationError("저장된 계정 ID가 다릅니다. --only 없이 두 토큰을 모두 등록하세요.")
    for kind in TOKEN_KINDS:
        if not isinstance(stored.get(kind), str) or not TOKEN_PATTERN.fullmatch(stored[kind]):
            raise RegistrationError("저장된 자격 증명 형식이 올바르지 않습니다. --only 없이 다시 등록하세요.")
    return stored


def save_credentials(credentials):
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


def register(account, worker, project, only=None, read_token=None):
    """Check each entered token and store the file only when every check passed.

    A failed check leaves the existing credentials file untouched.
    """
    if not re.fullmatch(r"[a-fA-F0-9]{32}", account):
        raise RegistrationError("Cloudflare 계정 ID 형식을 확인하세요.")
    opener = build_opener(ProxyHandler({}), NoRedirect())
    paths = {
        "workers": f"/workers/scripts/{quote(worker, safe='')}/deployments",
        "pages": f"/pages/projects/{quote(project, safe='')}",
    }
    kinds = (only,) if only else TOKEN_KINDS
    credentials = dict(read_stored_credentials(account)) if only else {"account_id": account}

    def check(kind, token):
        token = token.strip()
        if not TOKEN_PATTERN.fullmatch(token):
            raise RegistrationError(f"{kind} 토큰 형식 오류: {describe_token_input(token)}")
        other = credentials.get("pages" if kind == "workers" else "workers")
        if token == other:
            raise RegistrationError("Workers용과 Pages용은 서로 다른 토큰이어야 합니다.")
        if only and token == credentials.get(kind):
            raise RegistrationError(f"이미 저장된 {kind} 토큰과 같습니다. Roll 후 새로 표시된 값을 입력하세요.")
        token_type = verify_token(opener, account, token, kind)
        status, body = cloudflare_get(opener, f"{API_BASE}/accounts/{account}{paths[kind]}", token)
        if status in (401, 403):
            raise RegistrationError(
                f"{kind} 토큰은 유효하지만({token_type}) {kind} 배포 권한이 없습니다 (HTTP {status}{error_codes(body)}). "
                "Stream(영상)용 등 다른 용도의 토큰일 수 있습니다. 배포용 토큰을 입력하세요. 저장된 토큰은 바뀌지 않았습니다."
            )
        if status != 200 or not isinstance(body, dict) or body.get("success") is not True:
            raise RegistrationError(
                f"{kind} 토큰은 유효하지만({token_type}) 리소스 조회 실패 "
                f"(HTTP {status if status is not None else '연결 실패'}{error_codes(body)}). 토큰 권한과 계정 범위를 확인하세요."
            )
        credentials[kind] = token
        print(f"{kind} 토큰 확인: {token_type}, 활성 상태, 리소스 조회 권한 있음.", flush=True)

    if read_token is None:
        warnings.simplefilter("error", getpass.GetPassWarning)
        with open("/dev/tty", "w") as terminal:
            for kind in kinds:
                check(kind, getpass.getpass(f"{kind} 토큰 (입력 내용은 보이지 않습니다): ", stream=terminal))
    else:
        for kind in kinds:
            check(kind, read_token(kind))

    save_credentials(credentials)
    names = " ".join(kinds)
    print(f"{names} 토큰을 저장했습니다. 운영 배포는 실행하지 않았습니다.")


def git_output(*args):
    return subprocess.check_output(["git", *args], cwd=REPO, text=True).strip()


def clean_commit():
    if git_output("status", "--porcelain=v1", "--untracked-files=all"):
        raise RegistrationError("운영 작업은 기존 변경과 분리된 깨끗한 Git 작업 트리에서 실행하세요.")
    return git_output("rev-parse", "HEAD")


def run_checked(command, label):
    result = subprocess.run(command, cwd=REPO, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if result.returncode:
        raise RegistrationError(f"{label} 실패 (종료 코드 {result.returncode}). 운영 작업을 중단합니다.")


def artifact_digest(directory):
    digest = hashlib.sha256()
    for path in sorted(directory.rglob("*")):
        if path.is_symlink():
            raise RegistrationError("배포 산출물에 심볼릭 링크가 있습니다.")
        if path.is_file():
            with path.open("rb") as artifact:
                file_digest = hashlib.file_digest(artifact, "sha256").hexdigest()
            entry = [path.relative_to(directory).as_posix(), file_digest]
            digest.update((json.dumps(entry, ensure_ascii=False) + "\n").encode())
    return digest.hexdigest()


def public_pages_settings():
    settings = {}
    for name in ("NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL", "RESETEDU_RELEASE_ASSET_PREFIX"):
        if name in os.environ:
            settings[name] = os.environ[name]
    settings.setdefault("NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL", "8QAaCN7_lMUdENTr1slE")
    if settings["NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL"] != "8QAaCN7_lMUdENTr1slE":
        raise RegistrationError("Google Ads 구매 전환 레이블이 승인된 값과 다릅니다.")
    if settings.get("RESETEDU_RELEASE_ASSET_PREFIX", "") not in ("", "/__prison-release"):
        raise RegistrationError("Pages 배포의 자산 경로 설정을 확인하세요.")
    return settings


def unfinished_browser_tests(suite, trail=()):
    titles = []
    for spec in suite.get("specs", []):
        for test in spec["tests"]:
            if test["status"] != "expected":
                titles.append(" > ".join((test["status"], test["projectName"], *trail, spec["title"])))
    for child in suite.get("suites", []):
        titles += unfinished_browser_tests(child, (*trail, child["title"]))
    return titles


def run_pages_browser_checks(out, env):
    for name in ("RESETEDU_ADS_TEST_TAG", "RESETEDU_ADS_TEST_DESTINATION"):
        fixture = env.get(name)
        if not fixture or not Path(fixture).is_file():
            raise RegistrationError("격리 Google 태그 테스트용 로컬 JS 두 개를 지정하세요.")
    # Start the server for this checkout, even when another local test run has a server.
    env = {**env, "CI": "1", "RESETEDU_ADS_TEST_EXPORT": str(out)}
    with tempfile.TemporaryDirectory() as directory:
        command = ["npm", "--silent", "run", "test:browser", "--",
                   "--reporter=json", "--workers=2", "--retries=1", "--output", directory]
        result = subprocess.run(command, cwd=REPO, env=env, capture_output=True)
    report = json.loads(result.stdout)
    stats = report["stats"]
    if result.returncode or not stats["expected"] or stats["skipped"] or stats["unexpected"]:
        for title in unfinished_browser_tests(report):
            print(title, file=sys.stderr)
        raise RegistrationError(
            "브라우저 테스트의 미실행 또는 실패가 있어 산출물을 승인할 수 없습니다. "
            f"(실행 성공 {stats['expected']}, 재시도 통과 {stats['flaky']}, 건너뜀 {stats['skipped']}, 실패 {stats['unexpected']})"
        )
    return stats


def pages_build_provenance(env):
    # Use the same Next.js production dotenv resolution as the build process.
    command = """
const { createHash } = require("node:crypto");
require("@next/env").loadEnvConfig(process.cwd(), false, { info() {}, error() {} });
const publicVariables = Object.fromEntries(
  Object.keys(process.env).filter(name => name.startsWith("NEXT_PUBLIC_")).sort()
    .map(name => [name, createHash("sha256").update(process.env[name]).digest("hex")])
);
process.stdout.write(JSON.stringify({
  node: process.version, next: require("next/package.json").version, publicVariables
}));
"""
    output = subprocess.check_output(
        ["node", "-e", command], cwd=REPO, env={**env, "NODE_ENV": "production"},
        stderr=subprocess.DEVNULL,
    )
    provenance = json.loads(output)
    provenance["lockfile_sha256"] = hashlib.sha256((REPO / "package-lock.json").read_bytes()).hexdigest()
    return provenance


def prepared_pages(release_dir, general_release_id=None, prison_release_id=None):
    commit = clean_commit()
    out = REPO / "out"
    if out.exists() or out.is_symlink():
        raise RegistrationError("새로 만든 격리 작업 트리에서 out 없이 빌드 준비를 시작하세요.")
    if release_dir.exists() or release_dir.is_relative_to(REPO):
        raise RegistrationError("저장소 외부의 새 산출물 보존 디렉터리를 지정하세요.")
    settings = public_pages_settings()
    if general_release_id and prison_release_id:
        raise RegistrationError("일반과 수용자교육 릴리스를 함께 준비할 수 없습니다.")
    if prison_release_id:
        # A dedicated prison artifact is uploaded to its own preview branch and served by the router
        # under /__prison-release; it never replaces the production alias.
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,47}", prison_release_id):
            raise RegistrationError("수용자교육 Pages 릴리스 ID 형식을 확인하세요.")
        settings.update(RESETEDU_PRISON_RELEASE_ID=prison_release_id, RESETEDU_RELEASE_ASSET_PREFIX="/__prison-release")
    if general_release_id:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,47}", general_release_id):
            raise RegistrationError("일반 Pages 릴리스 ID 형식을 확인하세요.")
        settings.update(RESETEDU_GENERAL_RELEASE_ID=general_release_id,
                        RESETEDU_RELEASE_ASSET_PREFIX=f"/__general-{general_release_id}")
    env = {**os.environ, **settings}
    provenance = pages_build_provenance(env)
    run_checked(["npm", "test"], "정적 회귀 테스트")
    build = subprocess.run(["npm", "run", "build"], cwd=REPO, env=env,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if build.returncode:
        raise RegistrationError(f"Pages 빌드 실패 (종료 코드 {build.returncode}).")
    if clean_commit() != commit or not (out / "index.html").is_file():
        raise RegistrationError("빌드 이후 소스 또는 산출물이 예상과 다릅니다.")
    verify_ads_bundle(out, settings)
    # Search metadata of the fresh build: titles, descriptions, noindex, H1, alt, canonical, sitemap.
    seo = subprocess.run(["node", "scripts/seo-audit.mjs", str(out)], cwd=REPO, env=env)
    if seo.returncode:
        raise RegistrationError(f"SEO 점검 실패 (종료 코드 {seo.returncode}). node scripts/seo-audit.mjs out 결과를 확인하세요.")
    if general_release_id:
        namespace = out / f"__general-{general_release_id}"
        html = (out / "index.html").read_text()
        if f"/__general-{general_release_id}/_next/static/" not in html:
            raise RegistrationError("일반 홈페이지 HTML에 릴리스 전용 자산 경로가 없습니다.")
        shutil.copytree(out / "_next", namespace / "_next")
    elif prison_release_id:
        for route in ("prison-education", "admin/prison-education"):
            if "/__prison-release/_next/static/" not in (out / route / "index.html").read_text():
                raise RegistrationError("수용자교육 HTML에 전용 자산 경로가 없습니다.")
        # The local browser checks serve out/ directly, so mirror the prefixed asset namespace.
        namespace = out / "__prison-release"
        for folder in ("_next", "images", "fonts"):
            shutil.copytree(out / folder, namespace / folder)
    elif not settings.get("RESETEDU_RELEASE_ASSET_PREFIX"):
        verify_homepage_assets(out)
    browser_stats = run_pages_browser_checks(out, env)
    if clean_commit() != commit:
        raise RegistrationError("브라우저 테스트 이후 소스가 달라졌습니다.")
    release_dir.mkdir(mode=0o700)
    checksum = artifact_digest(out)
    shutil.copytree(out, release_dir / "out")
    if artifact_digest(release_dir / "out") != checksum:
        raise RegistrationError("보존 산출물의 체크섬이 다릅니다.")
    receipt = {"commit": commit, "project": "zzang1", "build": ["npm", "run", "build"],
               "settings": settings, "artifact_sha256": checksum,
               "provenance": provenance,
               "tests": ["npm test", "npm run test:browser"], "browser_stats": browser_stats,
               "built_at": datetime.now(timezone.utc).isoformat()}
    (release_dir / "build.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print("Pages 검증 산출물 보존 완료.")


def verify_ads_bundle(out, settings):
    label = settings.get("NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL")
    if label != "8QAaCN7_lMUdENTr1slE":
        raise RegistrationError("빌드 기록에 승인된 Google Ads 구매 전환 레이블이 없습니다.")
    if not any(label.encode() in chunk.read_bytes() for chunk in (out / "_next/static").rglob("*.js")):
        raise RegistrationError("Pages 번들에 승인된 Google Ads 구매 전환 레이블이 없습니다.")


def verify_pages_artifact(release_dir, commit, *, preview=False):
    receipt = json.loads((release_dir / "build.json").read_text())
    if receipt.get("commit") != commit or receipt.get("project") != "zzang1":
        raise RegistrationError("빌드 소스 커밋 또는 Pages 프로젝트가 다릅니다.")
    out = release_dir / "out"
    if not (out / "index.html").is_file() or artifact_digest(out) != receipt.get("artifact_sha256"):
        raise RegistrationError("보존된 Pages 산출물 체크섬이 다릅니다.")
    stats = receipt.get("browser_stats", {})
    if not stats.get("expected") or stats.get("skipped") or stats.get("unexpected"):
        raise RegistrationError("필수 브라우저 테스트 검증 기록이 없습니다.")
    settings = receipt.get("settings", {})
    verify_ads_bundle(out, settings)
    release_id = settings.get("RESETEDU_GENERAL_RELEASE_ID", "")
    prison_id = settings.get("RESETEDU_PRISON_RELEASE_ID", "")
    if preview and prison_id:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,47}", prison_id) or release_id or settings.get(
            "RESETEDU_RELEASE_ASSET_PREFIX"
        ) != "/__prison-release":
            raise RegistrationError("수용자교육 전용 프리뷰 산출물이 필요합니다.")
    elif preview:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,47}", release_id) or settings.get(
            "RESETEDU_RELEASE_ASSET_PREFIX"
        ) != f"/__general-{release_id}":
            raise RegistrationError("일반 Pages 전용 프리뷰 산출물이 필요합니다.")
    elif settings.get("RESETEDU_RELEASE_ASSET_PREFIX"):
        raise RegistrationError("수용자교육 산출물은 일반 Pages 운영 주소로 배포할 수 없습니다.")
    return out


def production_state(kind, target, account, token):
    project = f"/pages/projects/{quote(target, safe='')}"
    worker = f"/workers/scripts/{quote(target, safe='')}/deployments"
    url = f"https://api.cloudflare.com/client/v4/accounts/{account}" + (project if kind == "pages" else worker)
    opener = build_opener(ProxyHandler({}), NoRedirect())
    try:
        with opener.open(Request(url, headers={"Authorization": "Bearer " + token}), timeout=15) as response:
            result = json.load(response)["result"]
        if kind == "pages":
            deployment = result["canonical_deployment"]
            return {"id": deployment["id"], "branch": result["production_branch"],
                    "commit": deployment.get("deployment_trigger", {}).get("metadata", {}).get("commit_hash")}
        deployment = (result["deployments"] if isinstance(result, dict) else result)[0]
        return {"id": deployment["id"], "versions": [
            {"id": unit["version_id"], "percentage": unit["percentage"]} for unit in deployment["versions"]
        ]}
    except (OSError, KeyError, TypeError, ValueError, IndexError):
        raise RegistrationError("Cloudflare에서 현행 운영 배포를 확인할 수 없습니다.") from None


def preview_deployment(account, token, branch, commit):
    url = (f"https://api.cloudflare.com/client/v4/accounts/{account}/pages/projects/zzang1/deployments?"
           + urlencode({"env": "preview", "per_page": 25}))
    opener = build_opener(ProxyHandler({}), NoRedirect())
    try:
        with opener.open(Request(url, headers={"Authorization": "Bearer " + token}), timeout=15) as response:
            result = json.load(response)["result"]
        for deployment in result:
            trigger = deployment.get("deployment_trigger", {}).get("metadata", {})
            if trigger.get("branch") == branch and trigger.get("commit_hash") == commit:
                return {"id": deployment["id"], "url": deployment.get("url"), "branch": branch}
    except (OSError, KeyError, TypeError, ValueError):
        pass
    raise RegistrationError("업로드한 Pages 프리뷰 배포를 확인할 수 없습니다. Cloudflare 대시보드에서 확인하세요.")


def worker_versions(config):
    """Read-only: list recent versions of a configured Worker so a preview upload can be promoted."""
    if not git_output("ls-files", "--error-unmatch", "--", config):
        raise RegistrationError("Worker 구성은 Git에 기록해야 합니다.")
    target = tomllib.loads((REPO / config).read_text())["name"]
    credentials = json.loads(CREDENTIALS.read_text())
    token, account = credentials["workers"], credentials["account_id"]
    url = (f"https://api.cloudflare.com/client/v4/accounts/{account}/workers/scripts/"
           f"{quote(target, safe='')}/versions?" + urlencode({"per_page": 5}))
    opener = build_opener(ProxyHandler({}), NoRedirect())
    try:
        with opener.open(Request(url, headers={"Authorization": "Bearer " + token}), timeout=15) as response:
            result = json.load(response)["result"]
        items = result.get("items", result) if isinstance(result, dict) else result
        return {"worker": target, "versions": [{
            "id": item["id"], "created_on": item.get("metadata", {}).get("created_on"),
            "source": item.get("metadata", {}).get("source"),
            "annotations": {key: value for key, value in item.get("annotations", {}).items()
                            if key in ("workers/alias", "workers/tag", "workers/message")},
        } for item in items[:5]]}
    except (OSError, KeyError, TypeError, ValueError):
        raise RegistrationError("Cloudflare에서 Worker 버전 목록을 확인할 수 없습니다.") from None


def verify_rollback(kind, state, rollback_id):
    if kind == "pages":
        return state["branch"] == "main" and state["id"] == rollback_id
    return state["versions"] == [{"id": rollback_id, "percentage": 100}]


class HomepageAssets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()
        self.references = {}

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        path = fields.get("src" if tag == "script" else "href" if tag == "link" else "")
        if path:
            path = path.split("?", 1)[0]
        if path and re.fullmatch(r"(?:/__general-[a-z0-9-]+)?/_next/static/[A-Za-z0-9_./%\[\]-]+", path) and ".." not in path.split("/"):
            self.paths.add(path)
            self.references.setdefault(path, set()).add(
                tag if tag == "script" else f"link:{fields.get('rel', '')}"
            )


def public_bytes(url):
    opener = build_opener(ProxyHandler({}), NoRedirect())
    try:
        with opener.open(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=10) as response:
            return response.read()
    except HTTPError as error:
        if error.code == 404:
            return None
        raise RegistrationError(f"운영 자산 확인 실패 (HTTP {error.code}).") from None
    except OSError:
        raise RegistrationError("운영 자산을 확인할 수 없습니다.") from None


def homepage_assets():
    parser = HomepageAssets()
    html = public_bytes("https://resetedu.kr/")
    if html:
        parser.feed(html.decode("utf-8"))
    if not parser.paths:
        raise RegistrationError("운영 홈페이지의 공용 자산 목록을 확인할 수 없습니다.")
    return parser


def verify_homepage_assets(out):
    parser = homepage_assets()
    missing = []
    for path in sorted(parser.paths):
        current = public_bytes("https://zzang1.pages.dev" + path)
        if current is not None:
            candidate = out / path.lstrip("/")
            if not candidate.is_file() or candidate.read_bytes() != current:
                missing.append(path)
    if missing:
        raise RegistrationError(
            f"운영 홈페이지가 참조하는 공용 자산 {len(missing)}개가 후보에서 누락되거나 바뀌었습니다.\n"
            + "\n".join(missing)
        )


def audit_homepage_assets(out, fixed_deployment):
    if not re.fullmatch(r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}", fixed_deployment):
        raise RegistrationError("일반 홈페이지 고정 Pages 배포 UUID를 지정하세요.")
    if not (out / "index.html").is_file():
        raise RegistrationError("후보 Pages 내보내기 디렉터리를 지정하세요.")
    fixed_origin = f"https://{fixed_deployment[:8]}.zzang1.pages.dev"
    parser = homepage_assets()
    candidate_parser = HomepageAssets()
    candidate_parser.feed((out / "index.html").read_text())
    assets = []
    for path in sorted(parser.paths):
        candidate = out / path.lstrip("/")
        inputs = {
            "public": public_bytes("https://resetedu.kr" + path),
            "fixed": public_bytes(fixed_origin + path),
            "canonical": public_bytes("https://zzang1.pages.dev" + path),
            "candidate": candidate.read_bytes() if candidate.is_file() else None,
        }
        assets.append({
            "path": path,
            "references": sorted(parser.references[path]),
            "sha256": {
                source: hashlib.sha256(body).hexdigest() if body is not None else None
                for source, body in inputs.items()
            },
            "preservation_gate": inputs["canonical"] is None or inputs["canonical"] == inputs["candidate"],
            "public_matches_fixed": inputs["public"] is not None and inputs["public"] == inputs["fixed"],
        })
    missing_candidate_assets = sorted(
        path for path in candidate_parser.paths if not (out / path.lstrip("/")).is_file()
    )
    passed = (bool(candidate_parser.paths) and not missing_candidate_assets
              and all(asset["preservation_gate"] and asset["public_matches_fixed"] for asset in assets))
    return {
        "fixed_deployment": fixed_deployment,
        "assets": assets,
        "candidate_asset_count": len(candidate_parser.paths),
        "missing_candidate_assets": missing_candidate_assets,
        "passed": passed,
    }


def deploy(kind, config=None, preview_alias=None, promote_version=None, release_dir=None, rollback_id=None,
           pages_preview=False):
    commit = clean_commit()
    if not rollback_id or not re.fullmatch(r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}", rollback_id):
        raise RegistrationError("배포 대상의 현행 버전 또는 배포 UUID를 롤백 지점으로 지정하세요.")
    release_dir = release_dir.resolve()
    out = verify_pages_artifact(release_dir, commit, preview=pages_preview) if kind == "pages" else None
    target = "zzang1"
    if kind == "workers":
        config = config or "wrangler.worker.toml"
        if not git_output("ls-files", "--error-unmatch", "--", config):
            raise RegistrationError("Worker 구성은 Git에 기록해야 합니다.")
        target = tomllib.loads((REPO / config).read_text())["name"]
        if release_dir.is_relative_to(REPO):
            raise RegistrationError("저장소 외부의 Worker 기록 디렉터리를 지정하세요.")
        release_dir.mkdir(mode=0o700, exist_ok=True)
    receipt_path = release_dir / "deployment.json"
    if receipt_path.exists():
        raise RegistrationError("기존 배포 기록이 있습니다. 새 릴리스 디렉터리를 사용하세요.")
    run_checked(["npm", "test"], "정적 회귀 테스트")
    if clean_commit() != commit:
        raise RegistrationError("테스트 이후 배포 커밋이 달라졌습니다.")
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
        "pages": ["pages", "deploy", str(out), "--project-name", "zzang1", "--branch", "main", "--commit-hash", commit],
    }
    if pages_preview:
        settings = json.loads((release_dir / "build.json").read_text())["settings"]
        branch = ("prison-" + settings["RESETEDU_PRISON_RELEASE_ID"] if settings.get("RESETEDU_PRISON_RELEASE_ID")
                  else "general-" + settings["RESETEDU_GENERAL_RELEASE_ID"])
        commands["pages"] = ["pages", "deploy", str(out), "--project-name", "zzang1",
                             "--branch", branch, "--commit-hash", commit]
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
    before = production_state(kind, target, account, token)
    if kind == "pages" and not pages_preview:
        verify_homepage_assets(out)
    if not verify_rollback(kind, before, rollback_id):
        raise RegistrationError("지정한 롤백 지점이 현재 운영 버전과 다릅니다.")
    record = {"target": target, "kind": kind, "commit": commit, "before": before,
              "config": config, "requested_preview_alias": preview_alias,
              "requested_worker_version": promote_version,
              "requested_pages_preview": branch if pages_preview else None,
              "time": datetime.now(timezone.utc).isoformat()}
    receipt_path.write_text(json.dumps(record, indent=2) + "\n")
    with tempfile.TemporaryDirectory() as directory:
        log = Path(directory) / "wrangler.log"
        log.symlink_to("/dev/null")
        env["WRANGLER_LOG_PATH"] = str(log)
        result = subprocess.run(
            [str(wrangler), *commands[kind]],
            cwd=REPO,
            env=env,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    record["wrangler_exit"] = result.returncode
    try:
        record["after"] = production_state(kind, target, account, token)
    finally:
        receipt_path.write_text(json.dumps(record, indent=2) + "\n")
    if result.returncode:
        raise RegistrationError(f"{kind} Wrangler 종료 코드 {result.returncode}. 운영 상태와 릴리스 기록을 확인하세요.")
    if pages_preview and record["after"] != before:
        raise RegistrationError("Pages 프리뷰 업로드 후 운영 별칭이 변경됐습니다. 기록을 확인하세요.")
    if pages_preview:
        record["preview_deployment"] = preview_deployment(account, token, branch, commit)
        receipt_path.write_text(json.dumps(record, indent=2) + "\n")
    if kind == "pages" and not pages_preview and (record["after"]["commit"] != commit or record["after"]["id"] == before["id"]):
        raise RegistrationError("새 Pages 배포의 운영 반영이 아직 확인되지 않았습니다. 릴리스 기록을 확인하세요.")
    print(f"{kind} Wrangler 명령 및 운영 상태 조회 완료.")


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest="command", required=True)
    registration = commands.add_parser("register")
    registration.add_argument("--account", default=ACCOUNT_ID)
    registration.add_argument("--worker", default="reset-edu-kakao-auth")
    registration.add_argument("--project", default="zzang1")
    registration.add_argument("--only", choices=("workers", "pages"),
                              help="Replace one token and keep the other stored token")
    for sub in ("workers", "pages"):
        commands.add_parser(sub).add_argument("--rollback-id", required=True)
    for sub in ("workers", "pages"):
        commands.choices[sub].add_argument("--release-dir", type=Path, required=True)
    prepare = commands.add_parser("prepare-pages")
    prepare.add_argument("--release-dir", type=Path, required=True)
    prepare.add_argument("--general-release-id")
    prepare.add_argument("--prison-release-id")
    commands.choices["pages"].add_argument("--preview", action="store_true")
    versions = commands.add_parser("worker-versions", help="Read-only list of recent Worker versions")
    versions.add_argument("--config", default="wrangler.worker.toml")
    audit = commands.add_parser("audit-homepage-assets", help="Read-only production and local asset comparison")
    audit.add_argument("--out", type=Path, required=True)
    audit.add_argument("--fixed-deployment", required=True)
    workers = commands.choices["workers"]
    workers.add_argument("--config")
    worker_action = workers.add_mutually_exclusive_group()
    worker_action.add_argument("--preview-alias", help="Upload a Worker version without promoting its traffic")
    worker_action.add_argument("--promote-version", help="Promote an uploaded Worker version without changing triggers")
    options = parser.parse_args()
    if options.command == "register":
        register(options.account, options.worker, options.project, options.only)
    elif options.command == "prepare-pages":
        prepared_pages(options.release_dir.resolve(), options.general_release_id, options.prison_release_id)
    elif options.command == "worker-versions":
        print(json.dumps(worker_versions(options.config), indent=2))
    elif options.command == "audit-homepage-assets":
        report = audit_homepage_assets(options.out.resolve(), options.fixed_deployment)
        print(json.dumps(report, indent=2))
        if not report["passed"]:
            sys.exit(1)
    else:
        deploy(
            options.command,
            getattr(options, "config", None),
            getattr(options, "preview_alias", None),
            getattr(options, "promote_version", None),
            getattr(options, "release_dir", None),
            options.rollback_id,
            getattr(options, "preview", False),
        )


if __name__ == "__main__":
    try:
        main()
    except RegistrationError as error:
        sys.exit(str(error))
    except (Exception, KeyboardInterrupt):
        sys.exit("Cloudflare 작업을 완료하지 못했습니다. 인증 정보와 오류 상세는 출력하지 않았습니다.")
