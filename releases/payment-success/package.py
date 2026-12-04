"""Package the verified export without publishing homepage, RSC, or other route HTML."""
import argparse
from hashlib import sha256
from html.parser import HTMLParser
from urllib.parse import urlsplit
import json
from pathlib import Path
import re
import shutil


class DocumentAssets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.next_paths = set()

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        ref = fields.get("src" if tag == "script" else "href" if tag == "link" else "")
        if ref and "/_next/static/" in ref:
            self.next_paths.add(urlsplit(ref).path)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--prefix", required=True)
    args = parser.parse_args()
    if not re.fullmatch(r"/__payment-release-[a-z0-9-]+", args.prefix):
        parser.error("Invalid payment asset prefix")
    success = Path("payment/success/index.html")
    html = (args.out / success).read_bytes()
    if b'8QAaCN7_lMUdENTr1slE' not in b"".join(
        path.read_bytes() for path in (args.out / "_next/static").rglob("*.js")
    ):
        parser.error("Google Ads label is missing from the export")
    assets = DocumentAssets()
    assets.feed(html.decode("utf-8"))
    if not assets.next_paths or any(not x.startswith(args.prefix + "/_next/static/") for x in assets.next_paths):
        parser.error("The payment document references the shared Next asset namespace")
    for ref in assets.next_paths:
        if not (args.out / ref[len(args.prefix) + 1:]).is_file():
            parser.error("The payment document references an asset missing from the export")
    args.destination.mkdir(mode=0o700, parents=True, exist_ok=False)
    (args.destination / success).parent.mkdir(parents=True)
    shutil.copyfile(args.out / success, args.destination / success)
    shutil.copytree(args.out / "_next/static", args.destination / args.prefix.lstrip("/") / "_next/static")
    manifest = "\n".join(
        f"{sha256(file.read_bytes()).hexdigest()}  {file.relative_to(args.destination).as_posix()}"
        for file in sorted(args.destination.rglob("*")) if file.is_file()
    ) + "\n"
    print(json.dumps({"files": len(manifest.splitlines()), "sha256": sha256(manifest.encode()).hexdigest(),
                      "asset_prefix": args.prefix}))


if __name__ == "__main__":
    main()
