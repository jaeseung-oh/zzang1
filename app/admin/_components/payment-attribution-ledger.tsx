"use client";

import { Fragment, useMemo, useState } from "react";
import {
  ATTRIBUTION_BASES,
  ATTRIBUTION_CHANNELS,
  ATTRIBUTION_CHANNEL_GROUPS,
  ATTRIBUTION_CHANNEL_ORDER,
  type AttributionBasis,
  type AttributionChannel,
  type AttributionSummary,
  type AttributionTouch,
  type NoAdTouch,
  type PaymentAttributionView,
} from "@/lib/marketing/attribution-model";

type AnyRecord = Record<string, any>;
type LedgerRow = AnyRecord & { attribution_view?: PaymentAttributionView; attribution_channels?: Record<AttributionBasis, AttributionChannel> };

const paymentCourseOptions = ["전체", "기본 수료과정", "심화이수과정", "심리상담 종합과정"];
const basisOrder: AttributionBasis[] = ["lastAd", "first", "recent"];
const basisHelp: Record<AttributionBasis, string> = {
  lastAd: "광고 방문 이력이 있으면 마지막 광고 매체로, 없으면 결제 전 마지막 외부·검색 유입(없으면 직접유입)으로 집계합니다.",
  first: "브라우저에 처음 기록된 유입으로 집계합니다. 기존 결제 중 광고·UTM 방문으로 기록이 바뀐 건은 최초 유입을 알 수 없어 출처 확인 불가로 집계합니다.",
  recent: "결제 전 마지막으로 기록된 방문(직접 재방문 포함)으로 집계합니다. 기존 결제는 최근 방문을 보관하지 않아 출처 확인 불가로 집계합니다.",
};

function formatDate(value: any) {
  if (!value) return "-";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "-";
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(date).replace("T", " ");
}

function formatKrw(value: any) {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount) || amount <= 0) return "0원";
  return new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW", maximumFractionDigits: 0 }).format(amount);
}

function daysBetween(from?: string, to?: string) {
  const start = Date.parse(from || "");
  const end = Date.parse(to || "");
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  return Math.max(0, Math.floor((end - start) / 86400000));
}

const channelTone: Record<string, string> = {
  ad: "border-emerald-200 bg-emerald-50 text-emerald-900",
  googleAd: "border-blue-300 bg-blue-100 text-blue-900",
  organic: "border-sky-200 bg-sky-50 text-sky-900",
  referral: "border-indigo-200 bg-indigo-50 text-indigo-900",
  direct: "border-slate-200 bg-white text-slate-700",
  unknown: "border-amber-200 bg-amber-50 text-amber-900",
  none: "border-slate-200 bg-slate-50 text-slate-500",
};

function ChannelBadge({ touch, emptyLabel = "출처 확인 불가" }: { touch: AttributionTouch | NoAdTouch | null | undefined; emptyLabel?: string }) {
  if (touch && touch.channel === null) return <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-black ${channelTone.none}`}>광고 유입 없음</span>;
  const channel = (touch?.channel || "unknown") as AttributionChannel;
  const label = touch?.channel ? ATTRIBUTION_CHANNELS[channel] : emptyLabel;
  return <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-black ${channel === "google_ad" ? channelTone.googleAd : channelTone[ATTRIBUTION_CHANNEL_GROUPS[channel]]}`}>{label}</span>;
}

function asTouch(value: AttributionTouch | NoAdTouch | null | undefined): AttributionTouch | null {
  return value && value.channel ? (value as AttributionTouch) : null;
}

function clickIdText(touch: AttributionTouch | null) {
  if (!touch) return "-";
  const ids = touch.clickIds || [];
  const naverParams = touch.naverParams || [];
  if (!ids.length && !naverParams.length) return "미수집";
  return [ids.length ? ids.join(", ") : "", naverParams.length ? `네이버 파라미터 ${naverParams.length}개` : ""].filter(Boolean).join(" · ") + " 수집";
}

function TouchDetailTable({ view, paidAt }: { view: PaymentAttributionView; paidAt?: string }) {
  const columns: Array<{ label: string; touch: AttributionTouch | null; raw: AttributionTouch | NoAdTouch | null }> = view.model === "legacy"
    ? [{ label: "기존 단일 유입 기록", touch: view.single || null, raw: view.single || null }]
    : [
      { label: "최초 유입", touch: view.first, raw: view.first },
      { label: "최근 유입", touch: view.recent, raw: view.recent },
      { label: "마지막 광고 유입", touch: asTouch(view.lastAd), raw: view.lastAd },
    ];
  const rows: Array<{ label: string; render: (touch: AttributionTouch | null, raw: AttributionTouch | NoAdTouch | null) => React.ReactNode }> = [
    { label: "유입경로", render: (_touch, raw) => <ChannelBadge touch={raw} /> },
    { label: "유입 시각", render: (touch) => touch?.at ? `${formatDate(touch.at)}${daysBetween(touch.at, paidAt) !== null ? ` (결제 ${daysBetween(touch.at, paidAt)}일 전)` : ""}` : "-" },
    { label: "유입 출처 도메인", render: (touch) => touch?.referrerHost || (touch ? "없음(리퍼러 미전달)" : "-") },
    { label: "최초 진입 페이지", render: (touch) => touch?.landingPage || "-" },
    { label: "UTM Source", render: (touch) => touch?.utm?.source || "-" },
    { label: "UTM Medium", render: (touch) => touch?.utm?.medium || "-" },
    { label: "UTM Campaign", render: (touch) => touch?.utm?.campaign || touch?.naver?.campaign || "-" },
    { label: "UTM Term", render: (touch) => touch?.utm?.term || "-" },
    { label: "UTM Content", render: (touch) => touch?.utm?.content || "-" },
    { label: "광고 클릭 ID", render: (touch) => clickIdText(touch) },
    { label: "광고 키워드(광고 설정값)", render: (touch) => touch?.naver?.keyword || "-" },
    { label: "실제 검색어", render: (touch) => touch?.naver?.query || "-" },
    { label: "판정 근거", render: (touch) => touch?.reason || "-" },
  ];
  return <div className="overflow-x-auto">
    <table className="min-w-[640px] border-separate border-spacing-0 text-left text-xs">
      <thead><tr><th className="w-40 border-b border-slate-200 px-3 py-2 font-black text-slate-500">항목</th>{columns.map((column) => <th key={column.label} className="border-b border-slate-200 px-3 py-2 font-black text-slate-500">{column.label}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.label}><th className="border-b border-slate-100 px-3 py-2 align-top font-bold text-slate-500">{row.label}</th>{columns.map((column) => <td key={column.label} className="break-all border-b border-slate-100 px-3 py-2 align-top font-semibold text-slate-800">{row.render(column.touch, column.raw)}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

function PaymentDetail({ row }: { row: LedgerRow }) {
  const view = row.attribution_view;
  const modelText = view?.model === "v2"
    ? "유입 이력 기록(최초·최근·마지막 광고 별도 보관)" + (view.truncated ? " · 용량 제한으로 일부 생략" : "")
    : view?.model === "legacy"
      ? "기존 단일 유입 기록. 최초·최근 방문은 따로 보관되지 않았습니다. 원본 값은 변경하지 않고 화면에서만 다시 판정합니다."
      : "결제에 연결된 유입 정보가 없습니다(수집 전 결제, 저장소 차단, 이전 결제 경로 등).";
  const consent = view?.consent?.naverMeasurement;
  return <div className="space-y-3 bg-slate-50 px-3 py-4">
    <dl className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
      <div><dt className="font-black text-slate-500">결제 시각</dt><dd className="mt-1 font-bold text-slate-900">{formatDate(row.paid_at)}</dd></div>
      <div><dt className="font-black text-slate-500">결제금액</dt><dd className="mt-1 font-bold text-slate-900">{formatKrw(row.amount)}</dd></div>
      <div><dt className="font-black text-slate-500">주문번호</dt><dd className="mt-1 break-all font-mono text-slate-900">{row.order_id || "-"}</dd></div>
      <div><dt className="font-black text-slate-500">네이버 광고 측정 동의</dt><dd className="mt-1 font-bold text-slate-900">{consent === "granted" ? "허용" : consent === "denied" ? "허용 안 함" : consent === "unset" ? "선택 안 함" : "기록 없음"}</dd></div>
    </dl>
    <p className="text-xs font-semibold text-slate-600">기록 방식: {modelText}</p>
    {view && view.model !== "none" ? <TouchDetailTable view={view} paidAt={row.paid_at} /> : null}
    <details className="text-xs text-slate-600"><summary className="cursor-pointer font-bold">저장된 원본 컬럼 보기</summary>
      <dl className="mt-2 grid gap-1 sm:grid-cols-2">{["traffic_source", "traffic_medium", "traffic_campaign", "traffic_keyword", "traffic_content", "google_gclid", "naver_keyword", "naver_query", "naver_campaign", "landing_page", "referrer"].map((key) => <div key={key} className="flex gap-2"><dt className="w-32 shrink-0 font-mono text-slate-500">{key}</dt><dd className="break-all font-semibold text-slate-800">{key === "google_gclid" ? (row[key] ? "수집됨" : "-") : row[key] && row[key] !== "-" ? String(row[key]) : "-"}</dd></div>)}</dl>
    </details>
  </div>;
}

function SummaryCards({ summary, basis }: { summary: AttributionSummary | null; basis: AttributionBasis }) {
  if (!summary) return null;
  const bucket = summary.bases[basis];
  const channels = bucket.channels;
  const cards: Array<{ label: string; count: number; revenue: number; detail?: string; tone: string }> = [
    { label: ATTRIBUTION_CHANNELS.naver_ad, ...channels.naver_ad, tone: channelTone.ad },
    { label: ATTRIBUTION_CHANNELS.google_ad, ...channels.google_ad, tone: channelTone.googleAd },
    { label: "자연검색", ...bucket.groups.organic, detail: `네이버 ${channels.naver_organic.count} · 구글 ${channels.google_organic.count}`, tone: channelTone.organic },
    { label: "외부유입", ...bucket.groups.referral, detail: `블로그 ${channels.naver_blog.count} · 카페 ${channels.naver_cafe.count} · 카카오톡 ${channels.kakaotalk.count} · 기타 ${channels.other_referral.count}`, tone: channelTone.referral },
    { label: "직접유입", ...channels.direct, tone: channelTone.direct },
    { label: "출처 확인 불가", ...channels.unknown, tone: channelTone.unknown },
    { label: "전체 결제", ...summary.total, detail: `유입 이력 ${summary.models.v2} · 기존 기록 ${summary.models.legacy} · 정보 없음 ${summary.models.none}`, tone: "border-[#173968] bg-[#173968] text-white" },
  ];
  return <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
    {cards.map((card) => <div key={card.label} className={`rounded-lg border px-3 py-2 ${card.tone}`}>
      <p className="text-xs font-black opacity-80">{card.label}</p>
      <p className="mt-1 text-base font-black">{card.count.toLocaleString("ko-KR")}건</p>
      <p className="text-xs font-bold">{formatKrw(card.revenue)}</p>
      {card.detail ? <p className="mt-1 text-[11px] font-semibold leading-4 opacity-80">{card.detail}</p> : null}
    </div>)}
  </div>;
}

export function PaymentAttributionLedger({ fetchAdminJson }: { fetchAdminJson: (path: string) => Promise<AnyRecord> }) {
  const [rows, setRows] = useState<LedgerRow[]>([]);
  const [summary, setSummary] = useState<AttributionSummary | null>(null);
  const [scope, setScope] = useState<AnyRecord | null>(null);
  const [offset, setOffset] = useState(0);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [basis, setBasis] = useState<AttributionBasis>("lastAd");
  const [channel, setChannel] = useState("전체");
  const [course, setCourse] = useState("전체");
  const [amountMin, setAmountMin] = useState("");
  const [amountMax, setAmountMax] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const params = useMemo(() => ({ search: search.trim(), channel, course, amountMin: amountMin.trim(), amountMax: amountMax.trim(), dateFrom, dateTo }), [search, channel, course, amountMin, amountMax, dateFrom, dateTo]);

  const load = async (next = 0, nextBasis: AttributionBasis = basis) => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50", offset: String(next), basis: nextBasis });
      if (params.search) query.set("search", params.search);
      if (params.channel !== "전체") query.set("channel", params.channel);
      if (params.course !== "전체") query.set("course", params.course);
      if (params.amountMin) query.set("amount_min", params.amountMin);
      if (params.amountMax) query.set("amount_max", params.amountMax);
      if (params.dateFrom) query.set("date_from", params.dateFrom);
      if (params.dateTo) query.set("date_to", params.dateTo);
      const payload = await fetchAdminJson("/api/admin/supabase/payment-attribution?" + query.toString());
      setRows(payload.payments || []);
      setSummary(payload.attribution_summary || null);
      setScope(payload.attribution_scope || null);
      setOffset(next);
      setNextOffset(payload.nextOffset ?? null);
      setLoaded(true);
      setOpenId(null);
    } catch (loadError) {
      console.error(loadError);
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoading(false);
    }
  };

  const changeBasis = (next: AttributionBasis) => {
    setBasis(next);
    if (loaded && channel !== "전체") void load(0, next);
  };

  const inputClass = "min-h-10 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#173968]";
  return <details className="rounded-lg border border-[#d7deea] bg-white p-3 sm:p-4" data-testid="payment-attribution-ledger">
    <summary className="cursor-pointer font-bold text-slate-950">광고 결제 원장</summary>
    <section className="mt-3 space-y-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <p className="mt-1 text-sm font-semibold text-slate-600">실제 결제 승인 완료 건을 사이트에 기록된 유입정보와 연결해 확인합니다. 광고 플랫폼(구글 애즈·네이버 검색광고)의 자체 전환 집계와는 별개의 내부 통계입니다.</p>
        <button type="button" onClick={() => void load(0)} disabled={loading} className="min-h-10 shrink-0 rounded-lg bg-[#173968] px-4 text-sm font-black text-white disabled:bg-slate-300">{loading ? "조회 중" : loaded ? "광고 원장 새로고침" : "광고 원장 조회"}</button>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[1.3fr_170px_180px_110px_110px_140px_140px_80px]">
        <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void load(0); }} placeholder="키워드, 주문번호, 이메일, 출처 도메인, UTM 검색" className={inputClass} />
        <select aria-label="유입경로 필터" value={channel} onChange={(event) => setChannel(event.target.value)} className={inputClass}><option value="전체">유입경로 전체</option>{ATTRIBUTION_CHANNEL_ORDER.map((item) => <option key={item} value={item}>{ATTRIBUTION_CHANNELS[item]}</option>)}</select>
        <select aria-label="결제과정 필터" value={course} onChange={(event) => setCourse(event.target.value)} className={inputClass}>{paymentCourseOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        <input value={amountMin} onChange={(event) => setAmountMin(event.target.value.replace(/[^0-9]/g, ""))} placeholder="최소금액" className={inputClass} />
        <input value={amountMax} onChange={(event) => setAmountMax(event.target.value.replace(/[^0-9]/g, ""))} placeholder="최대금액" className={inputClass} />
        <input aria-label="결제 시작일" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className={inputClass} />
        <input aria-label="결제 종료일" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className={inputClass} />
        <button type="button" onClick={() => void load(0)} disabled={loading} className="min-h-10 rounded-lg bg-[#173968] px-4 text-sm font-black text-white disabled:bg-slate-300">검색</button>
      </div>

      {error ? <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800">{error}</div> : null}
      {loaded ? <>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="집계 기준">
          {basisOrder.map((item) => <button key={item} type="button" role="tab" aria-selected={basis === item} onClick={() => changeBasis(item)} className={`min-h-9 rounded-full border px-3 text-xs font-black ${basis === item ? "border-[#173968] bg-[#173968] text-white" : "border-slate-300 bg-white text-slate-700"}`}>{ATTRIBUTION_BASES[item]}</button>)}
        </div>
        <p className="text-xs font-semibold text-slate-600">{basisHelp[basis]} 결제 1건은 기준마다 한 번만 집계합니다.{scope ? ` 집계 대상: 조건에 맞는 승인 결제(최근 ${Number(scope.scanned || 0).toLocaleString("ko-KR")}건 조회${scope.capped ? ", 최대 1,000건까지만 조회되므로 기간을 좁혀 확인하세요" : ""}).` : ""} 환불·취소 건은 통계에서 제외합니다.</p>
        <SummaryCards summary={summary} basis={basis} />

        <div className="overflow-x-auto rounded-lg border border-[#d7deea]">
          <table className="min-w-[960px] table-fixed border-separate border-spacing-0 text-left text-sm">
            <thead><tr>{["결제 시각", "결제금액", "결제과정", "최초 유입", "최근 유입", "마지막 광고 유입", "상세"].map((label) => <th key={label} className="border-b border-slate-200 px-3 py-3 text-xs font-black text-slate-500">{label}</th>)}</tr></thead>
            <tbody>{rows.length ? rows.map((row) => {
              const id = String(row.id || row.order_id);
              const view = row.attribution_view;
              const open = openId === id;
              const legacy = view?.model === "legacy";
              return <Fragment key={id}>
                <tr className="hover:bg-slate-50">
                  <td className="border-b border-slate-100 px-3 py-3 font-semibold text-slate-700">{formatDate(row.paid_at)}</td>
                  <td className="border-b border-slate-100 px-3 py-3 font-black text-slate-950">{formatKrw(row.amount)}</td>
                  <td className="truncate border-b border-slate-100 px-3 py-3" title={row.course_name || "-"}>{row.course_name || "-"}</td>
                  <td className="border-b border-slate-100 px-3 py-3"><ChannelBadge touch={view?.first} /></td>
                  <td className="border-b border-slate-100 px-3 py-3"><ChannelBadge touch={view?.recent} />{legacy ? <p className="mt-1 text-[11px] font-semibold text-slate-500">기존 기록: {view?.single ? ATTRIBUTION_CHANNELS[view.single.channel] : "-"}</p> : null}</td>
                  <td className="border-b border-slate-100 px-3 py-3"><ChannelBadge touch={view?.lastAd} /></td>
                  <td className="border-b border-slate-100 px-3 py-3"><button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : id)} className="min-h-9 rounded-lg border border-[#B9C6D6] bg-white px-3 text-xs font-black text-[#23476C]">{open ? "닫기" : "상세보기"}</button></td>
                </tr>
                {open ? <tr><td colSpan={7} className="border-b border-slate-200 p-0"><PaymentDetail row={row} /></td></tr> : null}
              </Fragment>;
            }) : <tr><td colSpan={7} className="px-4 py-8 text-center text-sm font-semibold text-slate-500">조회된 결제 원장이 없습니다.</td></tr>}</tbody>
          </table>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button type="button" onClick={() => void load(Math.max(0, offset - 50))} disabled={loading || offset === 0} className="rounded-lg border border-[#d7deea] bg-white px-3 py-2 text-sm font-bold text-slate-700 disabled:text-slate-300 sm:px-4">이전 50건</button>
          <span className="text-xs font-bold text-slate-500">{rows.length ? offset + 1 : 0} - {offset + rows.length}</span>
          <button type="button" onClick={() => void load(nextOffset || 0)} disabled={loading || nextOffset === null} className="rounded-lg border border-[#d7deea] bg-white px-3 py-2 text-sm font-bold text-slate-700 disabled:text-slate-300 sm:px-4">다음 50건</button>
        </div>
      </> : null}
    </section>
  </details>;
}
