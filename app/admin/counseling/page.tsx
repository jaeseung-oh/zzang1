"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { paymentConfig } from "@/lib/payment/config";
const base = paymentConfig.confirmUrl.replace(/\/api\/payments\/confirm$/, "");
const labels: Record<string, string> = {
  written_draft: "작성 중",
  submitted: "상담접수",
  reviewing: "검토중",
  followup_requested: "추가질문",
  followup_answered: "추가답변 도착",
  phone_scheduling: "유선 일정 확인",
  phone_confirmation: "유선 확인 필요",
  completed: "상담완료",
  documents_preparing: "서류작성 중",
  documents_emailed: "이메일 발송 완료",
  reapplication_allowed: "재신청 허용",
};
const v2AnswerGroups = [
  ["현재 상황과 사건", ["current_life", "case_type", "case_narrative"]],
  [
    "사건에 대한 현재 생각",
    ["current_view", "impact_awareness", "responsibility"],
  ],
  [
    "사건의 원인과 반복 위험",
    [
      "cause_factors",
      "cause_understanding",
      "similar_history",
      "risk_situations",
    ],
  ],
  [
    "사건 이후의 변화와 재발방지",
    [
      "change_actions",
      "change_details",
      "prevention_plan",
      "prevention_commitments",
    ],
  ],
  [
    "현재 상태와 상담사에게 전달할 내용",
    ["current_concerns", "additional_message"],
  ],
] as const;
async function api(path: string, init: RequestInit = {}) {
  const u = await requireAuthenticatedUser();
  const r = await fetch(base + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${await u.getIdToken()}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.message);
  return d;
}
function AnswerView({ value }: { value: any }) {
  if (Array.isArray(value))
    return (
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {value.filter(Boolean).map((item, index) => (
          <li key={index}>{String(item)}</li>
        ))}
      </ul>
    );
  if (value && typeof value === "object")
    return (
      <dl className="mt-2 space-y-1">
        {Object.entries(value)
          .filter(([, v]) => v)
          .map(([key, v]) => (
            <div key={key} className="flex gap-2">
              <dt className="font-bold text-slate-600">
                {key === "choice" ? "선택" : key === "text" ? "설명" : key}
              </dt>
              <dd className="whitespace-pre-wrap break-words">{String(v)}</dd>
            </div>
          ))}
      </dl>
    );
  return (
    <p className="mt-2 whitespace-pre-wrap break-words text-sm">
      {String(value || "-")}
    </p>
  );
}
export default function AdminCounseling() {
  const [rows, setRows] = useState<any[]>([]),
    [pendingRows, setPendingRows] = useState<any[]>([]),
    [summary, setSummary] = useState<any>(null),
    [detail, setDetail] = useState<any>(null),
    [error, setError] = useState(""),
    [query, setQuery] = useState(""),
    [statusFilter, setStatusFilter] = useState(""),
    [typeFilter, setTypeFilter] = useState(""),
    [view, setView] = useState<"pending" | "requests">("pending"),
    [ageFilter, setAgeFilter] = useState("all"),
    [courseFilter, setCourseFilter] = useState(""),
    [sortOrder, setSortOrder] = useState("recent");
  const load = useCallback(async () => {
    try {
      const payload = await api("/api/admin/counseling");
      setRows(payload.requests || []);
      setPendingRows(payload.pendingPurchases || []);
      setSummary(payload.summary || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "조회 실패");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const open = async (id: string) => {
    try {
      setDetail(
        await api("/api/admin/counseling?id=" + encodeURIComponent(id)),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "조회 실패");
    }
  };
  const action = async (name: string, value?: string) => {
    if (!detail) return;
    const body: any = { requestId: detail.request.id, action: name };
    if (name === "followup") body.question = value;
    if (name === "note") body.note = value;
    if (name === "documents_emailed") body.email = detail.member?.email;
    if (
      name === "documents_emailed" &&
      !window.confirm(
        `심리상담의견서 및 기관탄원서를 ${body.email} 으로 발송하셨습니까?`,
      )
    )
      return;
    await api("/api/admin/counseling/action", {
      method: "POST",
      body: JSON.stringify(body),
    });
    await open(detail.request.id);
    await load();
  };
  const filtered = rows.filter(
    (r) =>
      (!statusFilter || r.status === statusFilter) &&
      (!typeFilter || r.counseling_type === typeFilter) &&
      (!query ||
        [
          r.id,
          r.member?.name,
          r.member?.email,
          r.member?.phone,
          r.address_province,
          r.address_city,
          r.course_name,
          r.case_type,
          r.counseling_type,
          r.status,
        ].some((v) =>
          String(v || "")
            .toLowerCase()
            .includes(query.toLowerCase()),
        )),
  );
  const pendingFiltered = pendingRows
    .filter(
      (row) =>
        (ageFilter === "all" ||
          (ageFilter === "24h" && Number(row.elapsed_hours || 0) >= 24) ||
          (ageFilter === "3d" && Number(row.elapsed_hours || 0) >= 72)) &&
        (!courseFilter || row.course_id === courseFilter) &&
        (!query ||
          [
            row.member?.name,
            row.member?.email,
            row.member?.phone,
            row.course_name,
            row.orderId,
          ].some((value) =>
            String(value || "").toLowerCase().includes(query.toLowerCase()),
          )),
    )
    .sort((a, b) => {
      const difference =
        new Date(a.paid_at || 0).getTime() - new Date(b.paid_at || 0).getTime();
      return sortOrder === "recent" ? -difference : difference;
    });
  const outreachMessage =
    "고객님, 리셋재범방지교육센터입니다. 신청하신 심리상담 종합과정의 결제는 완료되었으나, 심리상담 신청이 아직 확인되지 않았습니다. 홈페이지 로그인 후 마이페이지의 '심리상담 요청 및 현황'에서 서면 또는 유선상담을 선택해 신청해 주시기 바랍니다.";
  const recordOutreach = async (row: any) => {
    const method = window.prompt("안내 방법을 입력해 주세요. (예: 전화, 문자)", "전화");
    if (!method) return;
    const note = window.prompt("관리 메모 (선택)", "") || "";
    await api("/api/admin/counseling/action", {
      method: "POST",
      body: JSON.stringify({
        action: "outreach",
        orderId: row.orderId,
        enrollmentId: row.enrollmentId,
        method,
        note,
      }),
    });
    await load();
  };
  return (
    <main className="admin-counseling-page min-h-screen bg-slate-100 p-4 text-slate-900 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold text-blue-800">관리자 전용 · 민감정보</p>
            <h1 className="text-3xl font-black">심리상담 관리</h1>
          </div>
          <Link
            href="/admin/dashboard"
            className="rounded-xl border bg-white px-4 py-3 font-bold"
          >
            관리자 대시보드
          </Link>
        </header>
        {error ? (
          <p className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>
        ) : null}
        <section className="mt-6">
          <h2 className="text-xl font-black">상담 신청 관리 현황</h2>
          {summary ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              {[
                ["상담 신청 대기", summary.pending, "pending"],
                ["24시간 이상 미신청", summary.overdue24h, "overdue"],
                ["상담 진행 중", summary.inProgress, "progress"],
                ["상담 완료", summary.completed, "completed"],
              ].map(([label, count, key]) => (
                <button key={String(key)} type="button" onClick={() => { if (key === "pending" || key === "overdue") { setView("pending"); setAgeFilter(key === "overdue" ? "24h" : "all"); } else { setView("requests"); } }} className={`rounded-xl border bg-white p-4 text-left ${key === "overdue" ? "border-amber-300" : "border-slate-200"}`}>
                  <span className="block text-sm font-bold text-slate-600">{label}</span>
                  <strong className={`mt-2 block text-2xl ${key === "overdue" ? "text-amber-700" : "text-[#173968]"}`}>{String(count)}건</strong>
                </button>
              ))}
            </div>
          ) : error ? null : <p className="mt-3 rounded-xl bg-white p-4">현황을 불러오는 중입니다.</p>}
        </section>
        <div className="mt-6 flex gap-2">
          <button type="button" onClick={() => setView("pending")} className={`rounded-xl px-4 py-3 font-black ${view === "pending" ? "bg-[#173968] text-white" : "border bg-white"}`}>신청 대기</button>
          <button type="button" onClick={() => setView("requests")} className={`rounded-xl px-4 py-3 font-black ${view === "requests" ? "bg-[#173968] text-white" : "border bg-white"}`}>진행 중·완료</button>
        </div>
        <div className="mt-6 grid gap-2 sm:grid-cols-[1fr_180px_180px]">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="회원명·이메일·연락처·상담 ID 검색"
            className="rounded-xl border p-3"
          />
          {view === "requests" ? <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border p-3"
          >
            <option value="">전체 상담방식</option>
            <option value="written">서면상담</option>
            <option value="phone">유선상담</option>
          </select> : <select value={ageFilter} onChange={(e) => setAgeFilter(e.target.value)} className="rounded-xl border p-3"><option value="all">전체 미신청</option><option value="24h">24시간 이상</option><option value="3d">3일 이상</option></select>}
          {view === "requests" ? <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border p-3"
          >
            <option value="">전체 상태</option>
            {Object.entries(labels).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select> : <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="rounded-xl border p-3"><option value="recent">최근 결제순</option><option value="oldest">오래된 결제순</option></select>}
        </div>
        {view === "pending" ? <div className="mt-3"><select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} className="rounded-xl border bg-white p-3"><option value="">전체 교육과정</option>{Array.from(new Map(pendingRows.map((row) => [row.course_id, row.course_name])).entries()).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></div> : null}
        {view === "pending" ? (
          <div className="mt-4 overflow-x-auto rounded-xl border bg-white">
            <table className="w-full min-w-[1100px] text-sm"><thead><tr>{["고객명", "연락처", "교육과정", "구매 상품", "결제일시", "경과시간", "상담 신청상태", "안내 기록", "관리"].map((label) => <th key={label} className="border-b p-3 text-left">{label}</th>)}</tr></thead><tbody>{pendingFiltered.map((row) => <tr key={row.orderId} className={Number(row.elapsed_hours || 0) >= 24 ? "bg-amber-50" : ""}><td className="border-b p-3"><p className="font-bold">{row.member?.name || "-"}</p><p className="text-xs text-slate-500">{row.member?.email || "-"}</p></td><td className="border-b p-3">{row.member?.phone || "-"}</td><td className="border-b p-3">{row.course_name || "-"}</td><td className="border-b p-3">{row.product_title}</td><td className="border-b p-3">{row.paid_at ? new Date(row.paid_at).toLocaleString("ko-KR") : "-"}</td><td className="border-b p-3 font-bold">{row.elapsed_hours == null ? "-" : row.elapsed_hours >= 48 ? `${Math.floor(row.elapsed_hours / 24)}일` : `${Math.floor(row.elapsed_hours)}시간`}</td><td className="border-b p-3"><span className={`rounded-full px-2 py-1 text-xs font-black ${row.counseling_status === "written_draft" ? "bg-blue-100 text-blue-800" : Number(row.elapsed_hours || 0) >= 24 ? "bg-amber-200 text-amber-900" : "bg-slate-100 text-slate-700"}`}>{row.counseling_status === "written_draft" ? "서면 작성 중" : Number(row.elapsed_hours || 0) >= 24 ? "24시간 이상 미신청" : "신청 대기"}</span></td><td className="border-b p-3">{row.outreach ? <><p className="font-bold">{row.outreach.method}</p><p className="text-xs text-slate-500">{new Date(row.outreach.createdAt).toLocaleString("ko-KR")}</p></> : "안내 전"}</td><td className="border-b p-3"><div className="flex gap-2"><button type="button" onClick={() => void navigator.clipboard.writeText(outreachMessage)} className="rounded-lg border px-3 py-2 font-bold">안내문 복사</button><button type="button" onClick={() => void recordOutreach(row)} className="rounded-lg bg-[#173968] px-3 py-2 font-bold text-white">안내 기록</button></div></td></tr>)}</tbody></table>
            {pendingFiltered.length === 0 ? <p className="p-6 text-center text-slate-500">조건에 해당하는 상담 신청 대기 구매건이 없습니다.</p> : null}
          </div>
        ) : <div className="mt-4 overflow-x-auto rounded-xl border bg-white">
          <table className="min-w-[1250px] w-full text-sm">
            <thead>
              <tr>
                {[
                  "상담 ID",
                  "회원명",
                  "가입 이메일",
                  "연락처",
                  "거주 지역",
                  "구매과정",
                  "사건유형",
                  "방식",
                  "유선 희망일시",
                  "접수일",
                  "담당상담사",
                  "현재상태",
                ].map((x) => (
                  <th key={x} className="border-b p-3 text-left">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => void open(r.id)}
                  className="cursor-pointer hover:bg-blue-50"
                >
                  <td className="border-b p-3 font-mono">{r.id}</td>
                  <td className="border-b p-3">{r.member?.name || "-"}</td>
                  <td className="border-b p-3">{r.member?.email || "-"}</td>
                  <td className="border-b p-3">
                    {r.member?.phone || r.phone || "-"}
                  </td>
                  <td className="border-b p-3">
                    {[r.address_province, r.address_city].filter(Boolean).join(" ") || "-"}
                  </td>
                  <td className="border-b p-3">{r.course_name}</td>
                  <td className="border-b p-3">{r.case_type || "-"}</td>
                  <td className="border-b p-3">
                    {r.counseling_type === "written" ? "서면" : "유선"}
                  </td>
                  <td className="border-b p-3">
                    {r.counseling_type === "phone"
                      ? `${r.preferred_date || "날짜 미입력"} ${r.preferred_time || ""}`
                      : "-"}
                  </td>
                  <td className="border-b p-3">
                    {r.submitted_at || r.created_at}
                  </td>
                  <td className="border-b p-3">{r.counselor_id || "미지정"}</td>
                  <td className="border-b p-3">
                    {labels[r.status] || r.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
        {detail ? (
          <section className="mt-6 rounded-2xl border bg-white p-5">
            <h2 className="text-2xl font-black">상담 상세</h2>
            <dl className="mt-4 grid gap-2 sm:grid-cols-2">
              <div>회원명: {detail.member?.name || "-"}</div>
              <div>
                가입 이메일: <b>{detail.member?.email || "-"}</b>{" "}
                <button
                  onClick={() =>
                    navigator.clipboard.writeText(detail.member?.email || "")
                  }
                  className="underline"
                >
                  복사
                </button>
              </div>
              <div>
                연락처: {detail.member?.phone || detail.request.phone || "-"}
              </div>
              <div>과정: {detail.request.course_name}</div>
              <div>
                주소: {[detail.request.address_province, detail.request.address_city]
                  .filter(Boolean)
                  .join(" ") || "-"}
              </div>
              <div>사건유형: {detail.request.case_type || "-"}</div>
              <div>
                상담방식:{" "}
                {detail.request.counseling_type === "written"
                  ? "서면상담"
                  : "유선상담"}
              </div>
              <div>
                접수일:{" "}
                {detail.request.submitted_at ||
                  detail.request.created_at ||
                  "-"}
              </div>
              <div>담당상담사: {detail.request.counselor_id || "미지정"}</div>
              <div>
                현재상태:{" "}
                {labels[detail.request.status] || detail.request.status}
              </div>
            </dl>
            {detail.request.counseling_type === "phone" ? (
              <section className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <h3 className="text-lg font-black text-blue-950">
                  유선상담 요청내용
                </h3>
                <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="font-bold text-slate-600">신청 연락처</dt>
                    <dd className="mt-1 font-bold text-slate-950">
                      {detail.request.phone || detail.member?.phone || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-slate-600">희망 상담일</dt>
                    <dd className="mt-1 font-bold text-slate-950">
                      {detail.request.preferred_date || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-slate-600">희망 상담시간</dt>
                    <dd className="mt-1 font-bold text-slate-950">
                      {detail.request.preferred_time || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-slate-600">
                      연락 가능 시간대
                    </dt>
                    <dd className="mt-1 font-bold text-slate-950">
                      {(detail.request.available_periods || [])
                        .map(
                          (period: string) =>
                            ({
                              morning: "오전",
                              afternoon: "오후",
                              evening: "저녁",
                            })[period] || period,
                        )
                        .join(", ") || "-"}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 rounded-lg bg-white p-3">
                  <p className="text-sm font-bold text-slate-600">
                    상담 전 전달내용
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-slate-950">
                    {detail.request.phone_message || "전달내용 없음"}
                  </p>
                </div>
              </section>
            ) : null}
            {detail.answers?.some(
              (answer: any) =>
                answer.question_version === "written_counseling_v2",
            ) ? (
              <div className="mt-6 space-y-5">
                {v2AnswerGroups.map(([title, keys], index) => (
                  <section
                    key={title}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <h3 className="text-lg font-black text-slate-950">
                      {index + 1}. {title}
                    </h3>
                    <div className="mt-3 space-y-3">
                      {keys.map((key) => {
                        const answer = detail.answers.find(
                          (item: any) => item.question_key === key,
                        );
                        return answer ? (
                          <article
                            key={key}
                            className="rounded-xl bg-white p-4"
                          >
                            <h4 className="font-black text-slate-900">
                              {answer.question_number}.{" "}
                              {answer.question_snapshot}
                            </h4>
                            <AnswerView value={answer.answer_json} />
                          </article>
                        ) : null;
                      })}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {detail.answers?.map((a: any) => (
                  <article
                    key={a.id || a.question_key}
                    className="rounded-xl bg-slate-50 p-4"
                  >
                    <h3 className="font-black">
                      {a.question_number}. {a.question_snapshot}
                    </h3>
                    <AnswerView value={a.answer_json} />
                  </article>
                ))}
              </div>
            )}
            <h3 className="mt-6 text-xl font-black">추가질문/추가답변</h3>
            {detail.followups?.map((f: any) => (
              <article key={f.id} className="mt-2 rounded-xl border p-4">
                <p className="whitespace-pre-wrap font-bold">{f.question}</p>
                <p className="mt-2 whitespace-pre-wrap">
                  {f.answer || "답변 대기"}
                </p>
              </article>
            ))}
            <h3 className="mt-6 text-xl font-black">상담사 내부메모</h3>
            {detail.notes?.map((n: any) => (
              <p
                key={n.id}
                className="mt-2 rounded-xl bg-amber-50 p-3 whitespace-pre-wrap"
              >
                {n.note} · {n.admin_user_id} · {n.created_at}
              </p>
            ))}
            <div className="mt-6 flex flex-wrap gap-2">
              {[
                ["start_review", "검토 시작"],
                ["phone_confirmation", "유선 확인 필요"],
                ["complete", "상담 완료"],
                ["documents_preparing", "서류 작성 중"],
                ["documents_emailed", "이메일 발송 완료"],
                ["allow_reapplication", "재신청 허용"],
              ].map(([a, l]) => (
                <button
                  key={a}
                  onClick={() => void action(a)}
                  className="rounded-xl border bg-slate-900 px-4 py-3 font-bold text-white"
                >
                  {l}
                </button>
              ))}
              <button
                onClick={() => {
                  const v = prompt("회원에게 보낼 추가질문");
                  if (v) void action("followup", v);
                }}
                className="rounded-xl border px-4 py-3 font-bold"
              >
                추가질문 보내기
              </button>
              <button
                onClick={() => {
                  const v = prompt("회원에게 공개되지 않는 내부메모");
                  if (v) void action("note", v);
                }}
                className="rounded-xl border px-4 py-3 font-bold"
              >
                내부메모 추가
              </button>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
