"""Build and serve a local, read-only candidate without production credentials."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import subprocess
import tempfile


ROOT = Path(__file__).resolve().parent.parent
DIRECTORIES = ("app", "lib", "public", "test")
FILES = ("next.config.ts", "next-env.d.ts", "postcss.config.mjs", "tsconfig.json", "package.json", "package-lock.json")
IGNORE = shutil.ignore_patterns(".env*", ".dev.vars*", "*.pem", "*.key", "__pycache__")


def build():
    preview = Path(tempfile.mkdtemp(prefix="resetedu-isolated-preview-"))
    print(preview, flush=True)
    for name in DIRECTORIES:
        shutil.copytree(ROOT / name, preview / name, ignore=IGNORE)
    for name in FILES:
        shutil.copyfile(ROOT / name, preview / name)
    (preview / "node_modules").symlink_to(ROOT / "node_modules", target_is_directory=True)
    environment = {name: os.environ[name] for name in ("PATH", "LANG", "LC_ALL", "TMPDIR") if name in os.environ}
    environment.update({
        "NEXT_TELEMETRY_DISABLED": "1",
        "NEXT_PUBLIC_APP_ENV": "isolated-preview",
        "NEXT_PUBLIC_USE_FIREBASE_EMULATOR": "true",
        "NEXT_PUBLIC_FIREBASE_PROJECT_ID": "demo-resetedu-preview",
        "NEXT_PUBLIC_FIREBASE_API_KEY": "demo-preview-key",
        "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN": "localhost",
        "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET": "demo-resetedu-preview.invalid",
        "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID": "000000000000",
        "NEXT_PUBLIC_FIREBASE_APP_ID": "1:000000000000:web:preview",
        "NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID": "G-PREVIEW",
    })
    subprocess.run(["npm", "run", "build"], cwd=preview, env=environment, check=True)
    (preview / "isolated-static-preview").touch()


class PreviewHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self' 'unsafe-inline'; "
            "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
            "font-src 'self' data:; media-src 'self' blob:; worker-src 'self' blob:; "
            "connect-src 'none'; frame-src 'self'; frame-ancestors 'none'; "
            "object-src 'none'; form-action 'none'; base-uri 'self'",
        )
        super().end_headers()


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("build")
    serve = commands.add_parser("serve")
    serve.add_argument("directory", type=Path)
    serve.add_argument("--port", type=int, default=3037)
    opts = parser.parse_args()
    if opts.command == "build":
        build()
        return
    directory = opts.directory.resolve()
    if not (directory / "isolated-static-preview").is_file() or not (directory / "out/index.html").is_file():
        parser.error("Use the directory created by this script's build command.")
    handler = partial(PreviewHandler, directory=directory / "out")
    with ThreadingHTTPServer(("127.0.0.1", opts.port), handler) as server:
        print(f"Preview http://127.0.0.1:{opts.port}/", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
