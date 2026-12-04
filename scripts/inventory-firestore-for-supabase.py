"""Print production Firestore collection counts without exporting user data."""

import concurrent.futures
import json
import subprocess
import urllib.request


PROJECT = "jaeseung-try-2-34973152-e44aa"
DOCUMENTS = (
    f"https://firestore.googleapis.com/v1/projects/{PROJECT}"
    "/databases/(default)/documents"
)


def request_firestore(operation, payload, token):
    request = urllib.request.Request(
        f"{DOCUMENTS}:{operation}",
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def list_collections(token):
    page_token = ""
    while True:
        payload = {"pageSize": 100}
        if page_token:
            payload["pageToken"] = page_token
        page = request_firestore("listCollectionIds", payload, token)
        yield from page.get("collectionIds", [])
        page_token = page.get("nextPageToken")
        if not page_token:
            return


def count_collection(collection, token, include_descendants=False):
    rows = request_firestore(
        "runAggregationQuery",
        {
            "structuredAggregationQuery": {
                "structuredQuery": {
                    "from": [{
                        "collectionId": collection,
                        "allDescendants": include_descendants,
                    }],
                },
                "aggregations": [{"alias": "total", "count": {}}],
            },
        },
        token,
    )
    return next(
        int(row["result"]["aggregateFields"]["total"]["integerValue"])
        for row in rows
        if "result" in row
    )


def main():
    token = subprocess.check_output(
        ["gcloud", "auth", "print-access-token", "--quiet"], text=True
    ).strip()
    collections = sorted(list_collections(token))
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
        totals = executor.map(lambda name: count_collection(name, token), collections)
        inventory = dict(zip(collections, totals))

    print(json.dumps({
        "project": PROJECT,
        "rootCollectionCounts": inventory,
        "lessonCollectionGroupCount": count_collection("lessons", token, True),
    }, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
