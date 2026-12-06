import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

test("Cloudflare wrapper rejects dirty source, stale artifacts and bypass flags before deployment", () => {
  const root = mkdtempSync(path.join(tmpdir(), "resetedu-release-guard-"));
  try {
    const result = spawnSync("python3", ["-B", "-c", `
import importlib.util, json, subprocess, sys
from pathlib import Path

spec = importlib.util.spec_from_file_location("release_guard", sys.argv[1])
guard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guard)
root = Path(sys.argv[2])
guard.REPO = root
subprocess.run(["git", "init", "-q", str(root)], check=True)
def rejected(operation):
    try:
        operation()
    except guard.RegistrationError:
        return
    raise AssertionError("guard accepted invalid release")
(root / "untracked").touch()
rejected(guard.clean_commit)
release = root / "artifact"
out = release / "out"
chunks = out / "_next/static"
chunks.mkdir(parents=True)
(out / "index.html").touch()
js = chunks / "app.js"
label = "8QAaCN7_lMUdENTr1slE"
js.write_text(label)
receipt = {"project":"zzang1", "commit":"revision", "artifact_sha256":guard.artifact_digest(out),
           "settings":{"NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL":label},
           "browser_stats":{"expected":74, "skipped":0, "unexpected":0}}
manifest = release / "build.json"
manifest.write_text(json.dumps(receipt))
assert guard.verify_pages_artifact(release, "revision") == out
receipt["browser_stats"]["skipped"] = 1
manifest.write_text(json.dumps(receipt))
rejected(lambda: guard.verify_pages_artifact(release, "revision"))
receipt["browser_stats"]["skipped"] = 0
manifest.write_text(json.dumps(receipt))
rejected(lambda: guard.verify_pages_artifact(release, "another-revision"))
receipt["settings"]["RESETEDU_RELEASE_ASSET_PREFIX"] = "/__prison-release"
manifest.write_text(json.dumps(receipt))
rejected(lambda: guard.verify_pages_artifact(release, "revision"))
receipt["settings"].pop("RESETEDU_RELEASE_ASSET_PREFIX")
manifest.write_text(json.dumps(receipt))
js.write_text("changed")
rejected(lambda: guard.verify_pages_artifact(release, "revision"))
assert guard.verify_rollback("pages", {"branch":"main", "id":"live"}, "live")
assert not guard.verify_rollback("pages", {"branch":"main", "id":"other"}, "live")
assert not guard.verify_rollback("workers", {"versions":[{"id":"live", "percentage":50}]}, "live")
parser = guard.HomepageAssets()
parser.feed('<script src="/__general-dec06b/_next/static/app.js?dpl=dec06b"></script>'
            '<link rel="stylesheet" href="/_next/static/base.css">'
            '<script src="/__general-dec06b/_next/static/../bad.js"></script>'
            '<script src="https://example.invalid/_next/static/external.js"></script>')
assert parser.paths == {"/__general-dec06b/_next/static/app.js", "/_next/static/base.css"}
def public_bytes(url):
    return b'<script src="/_next/static/app.js"></script>' if url.endswith("resetedu.kr/") else b"missing-live-content"
guard.public_bytes = public_bytes
rejected(lambda: guard.verify_homepage_assets(out))
js.write_bytes(b"missing-live-content")
guard.verify_homepage_assets(out)
proc = subprocess.run([sys.executable, sys.argv[1], "pages", "--release-dir", str(release),
                       "--rollback-id", "invalid", "--skip-checks"], capture_output=True)
assert proc.returncode == 2 and b"unrecognized arguments" in proc.stderr
`, path.resolve("scripts/cloudflare-deploy.py"), root], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
