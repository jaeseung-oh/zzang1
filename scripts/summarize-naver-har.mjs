import { readFile } from "node:fs/promises";

const file = process.argv[2];
if (!file) {
  console.error("사용법: node scripts/summarize-naver-har.mjs <Chrome에서 저장한 HAR>");
  process.exit(1);
}

function object(value) {
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function packet(entry) {
  const request = entry.request;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.protocol !== "https:" || !["wcs.naver.com", "wcs.naver.net"].includes(url.hostname)
    || url.pathname !== "/b") return;

  const body = object(request.postData?.text);
  const fields = { ...Object.fromEntries(url.searchParams), ...body };
  const trans = object(fields.trans);
  const orderId = typeof trans.id === "string" && /^[a-f0-9]{64}$/.test(trans.id) ? trans.id : null;
  const value = /^(?:0|[1-9][0-9]{0,14})$/.test(String(trans.value)) ? Number(trans.value) : null;
  const startedAt = Date.parse(entry.startedDateTime);
  return {
    timeUtc: Number.isFinite(startedAt) ? new Date(startedAt).toISOString() : null,
    endpoint: url.origin + url.pathname,
    status: Number.isInteger(entry.response?.status) ? entry.response.status : null,
    wa: fields.wa === "s_282e28d6411b" ? fields.wa : null,
    packetType: trans.type === "purchase" ? "purchase"
      : trans.type === "duplicate_purchase" ? "duplicate_purchase"
      : fields.cnv || fields.cnv2 ? "legacy_conversion"
      : fields.trans ? "other_conversion"
      : Object.keys(fields).length ? "pageview_or_other" : "payload_missing",
    value,
    orderId,
    hasSaAttribution: Boolean(object(trans.ai).sa),
  };
}

try {
  const har = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(har.log?.entries)) throw new Error();
  const packets = har.log.entries.map(packet).filter(Boolean);
  const purchasesByOrder = {};
  for (const { packetType, orderId } of packets) {
    if (packetType === "purchase" && orderId) purchasesByOrder[orderId] = (purchasesByOrder[orderId] || 0) + 1;
  }
  console.log(JSON.stringify({ packets, purchasesByOrder }, null, 2));
} catch {
  console.error("HAR 파일을 읽을 수 없습니다.");
  process.exitCode = 1;
}
