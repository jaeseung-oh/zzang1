import hashlib
from pathlib import Path
import runpy
import tempfile
import unittest
from unittest.mock import patch


MODULE = runpy.run_path(str(Path(__file__).resolve().parents[1] / "scripts/cloudflare-deploy.py"))
AUDIT = MODULE["audit_homepage_assets"]
FIXED = "9a7abc3b-eb93-4c77-96a0-abca9de277e1"
ASSET = "/_next/static/css/example.css"
HOMEPAGE = f'<link rel="stylesheet" href="{ASSET}">'.encode()
LIVE = "https://resetedu.kr"
FIXED_ORIGIN = "https://9a7abc3b.zzang1.pages.dev"
CANONICAL = "https://zzang1.pages.dev"


class HomepageReleaseAuditTest(unittest.TestCase):
    def audit(self, *, public=b"old", fixed=b"old", canonical=b"old", candidate=b"old"):
        responses = {
            LIVE + "/": HOMEPAGE,
            LIVE + ASSET: public,
            FIXED_ORIGIN + ASSET: fixed,
            CANONICAL + ASSET: canonical,
        }
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory)
            (out / "index.html").write_bytes(HOMEPAGE)
            candidate_path = out / ASSET.lstrip("/")
            candidate_path.parent.mkdir(parents=True)
            if candidate is not None:
                candidate_path.write_bytes(candidate)
            with patch.dict(AUDIT.__globals__, public_bytes=responses.__getitem__):
                return AUDIT(out, FIXED)

    def test_identifies_missing_preserved_asset_and_reference(self):
        result = self.audit(candidate=None)
        asset, = result["assets"]
        self.assertFalse(result["passed"])
        self.assertFalse(asset["preservation_gate"])
        self.assertEqual(asset["references"], ["link:stylesheet"])
        self.assertEqual(asset["sha256"]["canonical"], hashlib.sha256(b"old").hexdigest())
        self.assertIsNone(asset["sha256"]["candidate"])
        self.assertEqual(result["missing_candidate_assets"], [ASSET])

    def test_detects_mixed_public_origin_even_when_candidate_preserves_asset(self):
        result = self.audit(public=b"unrelated")
        self.assertFalse(result["passed"])
        self.assertTrue(result["assets"][0]["preservation_gate"])
        self.assertFalse(result["assets"][0]["public_matches_fixed"])

    def test_passes_when_public_and_fixed_match_and_candidate_preserves_asset(self):
        self.assertTrue(self.audit()["passed"])


if __name__ == "__main__":
    unittest.main()
