"""Check that a router preview serves matching documents, Flight and asset bytes."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from html.parser import HTMLParser
import json
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def read(origin, path, *, flight=False, release_id=None):
    headers = {"User-Agent": "Mozilla/5.0", "Accept": "text/x-component" if flight else "text/html"}
    if flight:
        headers["RSC"] = "1"
    if release_id:
        headers["x-deployment-id"] = release_id
    try:
        with build_opener(NoRedirect()).open(Request(origin + path, headers=headers), timeout=15) as response:
            return response.status, response.headers, response.read()
    except HTTPError as error:
        return error.code, error.headers, b""


class Assets(HTMLParser):
    def __init__(self, document):
        super().__init__()
        self.paths = set()
        self.feed(document.decode())

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        path = fields.get("src" if tag == "script" else "href" if tag == "link" else "", "")
        url = urlsplit(path)
        if path.startswith("/") and not url.netloc and "/_next/static/" in url.path and url.path.endswith((".js", ".css")):
            self.paths.add(path)


def verify(args):
    prefix = f"/__general-{args.id}"
    prison_prefix = "/__prison-release"
    payment = (args.general, prefix, args.id) if args.payment_general else (args.legacy, "", None)
    routes = [
        ("/", args.general, prefix, args.id),
        ("/courses/", args.general, prefix, args.id),
        ("/login/", args.general, prefix, args.id),
        ("/dashboard/", args.general, prefix, args.id),
        ("/admin/", args.prison, prison_prefix, None),
        ("/prison-education/", args.prison, prison_prefix, None),
        ("/admin/prison-education/", args.prison, prison_prefix, None),
        # With GENERAL_PAYMENT_PAGES = "general" in the router these two follow the general release.
        ("/checkout/", *payment),
        ("/payment/success/", *payment),
    ]
    assets = {}
    for path, owner, namespace, deployment_id in routes:
        status, _, document = read(args.router, path)
        assert status == 200, (path, status)
        direct = Assets(read(owner, path)[2]).paths
        seen = Assets(document).paths
        assert direct and seen == direct, (path, sorted(direct - seen), sorted(seen - direct))
        assert all(asset.startswith(namespace + "/_next/static/") for asset in seen), path
        for asset in seen:
            assets[asset] = (owner, asset.removeprefix(prison_prefix) if namespace == prison_prefix else asset)
        flight = path + "index.txt"
        status, headers, data = read(args.router, flight, flight=True, release_id=deployment_id)
        if namespace == prison_prefix and path != "/admin/":
            assert status == 307 and headers["Location"] == args.router + path, (flight, status)
        else:
            expected_status, _, expected = read(owner, flight, flight=True, release_id=deployment_id)
            assert status == expected_status == 200 and data == expected, (flight, status, expected_status)
    for path in ("/", "/courses/", "/login/"):
        for asset in Assets(read(args.legacy, path)[2]).paths:
            assets[asset] = (args.legacy, asset)
    for path, namespace in (("/courses/", None), ("/admin/", args.id), ("/payment/success/", None if args.payment_general else args.id)):
        status, headers, _ = read(args.router, path + "index.txt", flight=True, release_id=namespace)
        assert status == 307 and headers["Location"] == args.router + path, (path, status)
    for path in ("/_next/static/does-not-exist.js", prefix + "/_next/static/does-not-exist.css"):
        status, headers, _ = read(args.router, path)
        assert status == 404 and "text/html" not in headers.get("Content-Type", ""), (path, status)

    def asset_hash(entry):
        path, (owner, upstream) = entry
        status, headers, body = read(args.router, path)
        direct_status, _, direct = read(owner, upstream)
        mime = headers.get("Content-Type", "").lower()
        expected = "text/css" if urlsplit(path).path.endswith(".css") else "javascript"
        assert status == direct_status == 200 and expected in mime and body == direct, (path, status, mime, direct_status)
        return path, sha256(body).hexdigest()

    with ThreadPoolExecutor(max_workers=8) as executor:
        hashes = dict(executor.map(asset_hash, sorted(assets.items())))
    return {"verified_documents": len(routes), "asset_sha256": hashes}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--payment-general", action="store_true", help="checkout and payment follow the general release")
    for option in ("router", "general", "legacy", "prison", "id"):
        parser.add_argument("--" + option, required=True)
    print(json.dumps(verify(parser.parse_args()), indent=2))
