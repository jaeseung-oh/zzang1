"""Registration checks for scripts/cloudflare-deploy.py with a mocked Cloudflare API (no network)."""
import io
import json
from pathlib import Path
import runpy
import stat
import tempfile
import unittest
from urllib.error import HTTPError

MODULE = runpy.run_path(str(Path(__file__).resolve().parents[1] / "scripts/cloudflare-deploy.py"))
REGISTER = MODULE["register"]
GLOBALS = REGISTER.__globals__
ERROR = GLOBALS["RegistrationError"]
ACCOUNT = "a" * 32
# Fake values only. Shapes: legacy 40 chars, new user token, new account token.
LEGACY = "L" * 40
USER = "cfut_" + "u" * 40
ACCT = "cfat_" + "c" * 40
OTHER = "cfat_" + "o" * 40


class Response(io.BytesIO):
    status = 200

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


class FakeOpener:
    def __init__(self, account_tokens, user_tokens, resource_tokens):
        self.account_tokens, self.user_tokens, self.resource_tokens = account_tokens, user_tokens, resource_tokens
        self.calls = []

    def open(self, request, timeout):
        url = request.full_url
        token = request.get_header("Authorization").removeprefix("Bearer ")
        self.calls.append(url)
        if url.endswith(f"/accounts/{ACCOUNT}/tokens/verify"):
            allowed = token in self.account_tokens
        elif url.endswith("/user/tokens/verify"):
            allowed = token in self.user_tokens
        else:
            allowed = token in self.resource_tokens
        if not allowed:
            body = json.dumps({"success": False, "errors": [{"code": 1000, "message": "Invalid API Token"}]})
            raise HTTPError(url, 401, "Unauthorized", {}, io.BytesIO(body.encode()))
        result = {"status": "active"} if url.endswith("/verify") else {}
        return Response(json.dumps({"success": True, "result": result}).encode())


class RegisterTest(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        base = Path(self.directory.name) / "cloudflare"
        self.saved = {name: GLOBALS[name] for name in ("DIRECTORY", "CREDENTIALS", "build_opener")}
        GLOBALS["DIRECTORY"], GLOBALS["CREDENTIALS"] = base, base / "deploy.json"
        self.path = base / "deploy.json"

    def tearDown(self):
        GLOBALS.update(self.saved)
        self.directory.cleanup()

    def run_register(self, opener, tokens, only=None):
        GLOBALS["build_opener"] = lambda *args: opener
        REGISTER(ACCOUNT, "worker", "project", only, read_token=lambda kind: tokens[kind])

    def store(self, credentials):
        self.path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.path.write_text(json.dumps(credentials))
        self.path.chmod(0o600)

    def test_user_token_falls_back_to_user_verify(self):
        opener = FakeOpener({ACCT}, {USER}, {ACCT, USER})
        self.run_register(opener, {"workers": USER, "pages": ACCT})
        self.assertEqual(json.loads(self.path.read_text()), {"account_id": ACCOUNT, "workers": USER, "pages": ACCT})
        self.assertEqual(stat.S_IMODE(self.path.stat().st_mode), 0o600)
        self.assertTrue(any(url.endswith("/user/tokens/verify") for url in opener.calls))

    def test_legacy_forty_character_token_still_works(self):
        opener = FakeOpener({LEGACY}, set(), {LEGACY, ACCT})
        opener.account_tokens.add(ACCT)
        self.run_register(opener, {"workers": LEGACY, "pages": ACCT})
        self.assertEqual(json.loads(self.path.read_text())["workers"], LEGACY)

    def test_surrounding_whitespace_is_removed(self):
        opener = FakeOpener({ACCT, OTHER}, set(), {ACCT, OTHER})
        self.run_register(opener, {"workers": f"  {ACCT}\r\n", "pages": f"{OTHER}\n"})
        self.assertEqual(json.loads(self.path.read_text())["workers"], ACCT)

    def test_malformed_input_is_explained_without_echoing_it(self):
        cases = ((f"Bearer {ACCT}", "Bearer"), (ACCT[:10] + " " + ACCT[10:], "공백"), (f'"{ACCT}"', "따옴표"))
        for bad, hint in cases:
            with self.subTest(hint=hint), self.assertRaises(ERROR) as caught:
                self.run_register(FakeOpener(set(), set(), set()), {"workers": bad, "pages": OTHER})
            self.assertIn(hint, str(caught.exception))
            self.assertNotIn(ACCT[5:20], str(caught.exception))
        self.assertFalse(self.path.exists())

    def test_invalid_token_reports_both_endpoints_and_keeps_old_file(self):
        old = {"account_id": ACCOUNT, "workers": LEGACY, "pages": ACCT}
        self.store(old)
        with self.assertRaises(ERROR) as caught:
            self.run_register(FakeOpener({LEGACY}, set(), {LEGACY}), {"workers": LEGACY, "pages": OTHER})
        message = str(caught.exception)
        self.assertIn("pages 토큰 인증 실패", message)
        self.assertIn("계정 API 토큰 검증 HTTP 401", message)
        self.assertIn("사용자 API 토큰 검증 HTTP 401", message)
        self.assertIn("1000", message)
        self.assertNotIn(OTHER, message)
        self.assertEqual(json.loads(self.path.read_text()), old)

    def test_resource_permission_failure_keeps_old_file(self):
        old = {"account_id": ACCOUNT, "workers": LEGACY, "pages": ACCT}
        self.store(old)
        with self.assertRaises(ERROR) as caught:
            self.run_register(FakeOpener({OTHER, USER}, set(), {USER}), {"workers": USER, "pages": OTHER})
        self.assertIn("배포 권한이 없습니다", str(caught.exception))
        self.assertIn("Stream", str(caught.exception))
        self.assertEqual(json.loads(self.path.read_text()), old)

    def test_only_replaces_one_token_and_keeps_the_other(self):
        self.store({"account_id": ACCOUNT, "workers": LEGACY, "pages": ACCT})
        self.run_register(FakeOpener(set(), {USER}, {USER}), {"pages": USER}, only="pages")
        self.assertEqual(json.loads(self.path.read_text()), {"account_id": ACCOUNT, "workers": LEGACY, "pages": USER})

    def test_only_rejects_the_pre_roll_value_and_duplicates(self):
        old = {"account_id": ACCOUNT, "workers": LEGACY, "pages": ACCT}
        self.store(old)
        for value, hint in ((ACCT, "이미 저장된"), (LEGACY, "서로 다른")):
            with self.subTest(hint=hint), self.assertRaises(ERROR) as caught:
                self.run_register(FakeOpener({ACCT, LEGACY}, set(), {ACCT, LEGACY}), {"pages": value}, only="pages")
            self.assertIn(hint, str(caught.exception))
        self.assertEqual(json.loads(self.path.read_text()), old)

    def test_only_requires_existing_file(self):
        with self.assertRaises(ERROR):
            self.run_register(FakeOpener(set(), set(), set()), {"pages": USER}, only="pages")


if __name__ == "__main__":
    unittest.main()
