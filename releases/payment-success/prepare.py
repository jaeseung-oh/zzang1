"""Prepare only the payment success document, plus its complete static chunk namespace."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("stage", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--prefix", required=True)
    args = parser.parse_args()
    if not re.fullmatch(r"/__payment-release-[a-z0-9-]+", args.prefix):
        parser.error("Invalid payment asset prefix")
    source = Path(__file__).resolve().parents[2]
    if subprocess.check_output(["git", "status", "--porcelain", "--untracked-files=all"], cwd=source):
        parser.error("Build the release from a clean checkout")
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=source, text=True).strip()
    if args.stage.exists() or args.destination.exists():
        parser.error("Use new staging and artifact directories")
    args.stage.mkdir(mode=0o700, parents=True)
    archive = subprocess.check_output(["git", "archive", commit], cwd=source)
    subprocess.run(["tar", "-xf", "-", "-C", str(args.stage)], input=archive, check=True)
    success = args.stage / "app/payment/success/page.tsx"
    entrypoints = {"page", "route", "sitemap", "robots"}
    for file in (args.stage / "app").rglob("*"):
        if file.is_file() and file.stem in entrypoints and file != success:
            file.rename(file.with_name(file.name + ".inactive"))
    if not success.is_file():
        parser.error("The staged payment entry point is missing")
    (args.stage / "node_modules").symlink_to(source / "node_modules", target_is_directory=True)
    print(json.dumps({"commit": commit, "stage": str(args.stage), "destination": str(args.destination),
                      "build": "npm run build", "asset_prefix": args.prefix}))


if __name__ == "__main__":
    main()
