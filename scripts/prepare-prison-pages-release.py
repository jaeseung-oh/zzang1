"""Copy the published prison routes and their assets into a separate Pages upload."""

import argparse
import shutil
from pathlib import Path


ROUTES = (
    "prison-education",
    "admin/prison-education",
    "verify-document",
)
PUBLIC_ASSETS = (
    "fonts/NanumGothic-Regular.ttf",
    "images/resetedu-document-watermark.png",
    "images/리셋에듀센터 직인.png",
    "images/수감자교육 워크북 표지.png",
)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    out = Path("out")
    destination = args.destination
    destination.mkdir(parents=True, exist_ok=False)

    for route in ROUTES:
        shutil.copytree(out / route, destination / route)

    shutil.copytree(out / "_next", destination / "_next")
    app_chunks = destination / "_next/static/chunks/app"
    for child in app_chunks.iterdir():
        if child.is_dir() and child.name not in {"admin", "prison-education", "verify-document"}:
            shutil.rmtree(child)
    admin_chunks = app_chunks / "admin"
    if admin_chunks.is_dir():
        for child in admin_chunks.iterdir():
            if child.is_dir() and child.name != "prison-education":
                shutil.rmtree(child)

    for path in PUBLIC_ASSETS:
        target = destination / path
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(out / path, target)

    for route in (*ROUTES, "prison-education/checkout", "prison-education/payment/success"):
        html = (destination / route / "index.html").read_text()
        if "/__prison-release/_next/" not in html:
            raise ValueError("The release requires RESETEDU_RELEASE_ASSET_PREFIX=/__prison-release")


if __name__ == "__main__":
    main()
