"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AdminGuard } from "@/app/components/auth/AdminGuard";
import type { Column } from "@/lib/columns/catalog";
import { initialColumn } from "@/lib/columns/initial";
import { reviewApi } from "@/lib/reviews/client";

const empty: Column = {
  slug: "", title: "", summary: "", description: "", seoTitle: "", author: "리셋재범방지교육센터",
  cover: "", coverAlt: "", body: "", publishedAt: "", updatedAt: "", status: "draft", featured: false, featuredOrder: 0,
};
const statuses = { draft: "임시저장", private: "비공개", published: "공개" };
const fields = {
  slug: "고유 URL 슬러그", title: "제목", author: "작성자", cover: "대표 이미지 경로", coverAlt: "대표 이미지 대체 텍스트",
  seoTitle: "검색 제목", publishedAt: "게시일",
} as const;
const inputClass = "min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-normal";
const demoKey = "resetedu:column-editor-demo";

export default function AdminColumnsPage() {
  const [demo, setDemo] = useState(false);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_COLUMN_EDITOR_DEMO === "1"
      && (location.hostname === "localhost" || location.hostname.endsWith(".zzang1.pages.dev"))) setDemo(true);
  }, []);
  if (demo) return <ColumnEditor demo />;
  return <AdminGuard><ColumnEditor /></AdminGuard>;
}

function ColumnEditor({ demo = false }: { demo?: boolean }) {
  const [columns, setColumns] = useState<Column[]>([]);
  const [draft, setDraft] = useState<Column>(empty);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (demo) {
      try {
        const stored = sessionStorage.getItem(demoKey);
        setColumns(stored ? JSON.parse(stored) : [{ ...initialColumn, status: "published" }]);
      } catch {
        setColumns([{ ...initialColumn, status: "published" }]);
      }
      setBusy(false);
      return;
    }
    reviewApi("/api/admin/columns", {}, true).then((data) => setColumns(data.columns))
      .catch((error) => setNotice(error.message)).finally(() => setBusy(false));
  }, [demo]);

  function change<Key extends keyof Column>(key: Key, value: Column[Key]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      if (demo) {
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug) || (!editing && columns.some((column) => column.slug === draft.slug))) {
          setNotice("고유 URL을 확인해 주세요.");
          return;
        }
        const saved = { ...draft, updatedAt: new Date().toISOString() };
        const rows = [saved, ...columns.filter((column) => column.slug !== saved.slug)];
        sessionStorage.setItem(demoKey, JSON.stringify(rows));
        setDraft(saved);
        setColumns(rows);
        setEditing(true);
        setNotice("현재 브라우저의 미리보기에 저장했습니다.");
        return;
      }
      const data = await reviewApi("/api/admin/columns", { method: editing ? "PATCH" : "POST", body: JSON.stringify(draft) }, true);
      const saved: Column = data.column;
      setDraft(saved);
      setEditing(true);
      setColumns((rows) => [saved, ...rows.filter((row) => row.slug !== saved.slug)]);
      setNotice(data.message);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "칼럼 저장에 실패했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-10 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-5">
        <h1 className="text-2xl font-bold text-[#173968]">전문가 칼럼 관리</h1>
        <Link href="/admin/dashboard/" className="text-sm font-semibold underline">관리자 대시보드</Link>
      </div>
      {demo && <p className="mt-4 border-l-2 border-[#2457C5] bg-slate-50 px-3 py-2 text-sm">관리 화면 미리보기입니다. 변경 내용은 현재 탭에만 저장됩니다.</p>}
      <p role="status" className="my-4 text-sm text-slate-700">{notice || (busy ? "불러오는 중입니다." : "")}</p>
      <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="space-y-3">
          <button type="button" onClick={() => { setDraft(empty); setEditing(false); }} className="min-h-11 w-full rounded-md border px-4 font-semibold text-[#173968]">새 칼럼 등록</button>
          {columns.map((column) => (
            <button type="button" key={column.slug} onClick={() => { setDraft(column); setEditing(true); }} className="block w-full border-b px-2 py-3 text-left text-sm">
              <span className="block text-xs text-slate-600">{statuses[column.status]}</span>{column.title || column.slug}
            </button>
          ))}
        </aside>
        <form onSubmit={save} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {Object.entries(fields).map(([rawKey, label]) => {
              const key = rawKey as keyof typeof fields;
              return <label key={key} className="grid gap-1 text-sm font-semibold">{label}
                <input className={inputClass} type={key === "publishedAt" ? "date" : "text"} value={draft[key]} readOnly={key === "slug" && editing} required={key === "slug"} onChange={(event) => change(key, event.target.value)} />
              </label>;
            })}
            <label className="grid gap-1 text-sm font-semibold">공개 상태
              <select className={inputClass} value={draft.status} onChange={(event) => change("status", event.target.value as Column["status"])}>
                {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={draft.featured} onChange={(event) => change("featured", event.target.checked)} />메인페이지 고정 노출</label>
            <label className="grid gap-1 text-sm font-semibold">메인 노출 순서
              <input type="number" min="0" max="999" value={draft.featuredOrder} className={inputClass} onChange={(event) => change("featuredOrder", Number(event.target.value))} />
            </label>
          </div>
          {([ ["summary", "본문 요약", 3], ["description", "검색 설명", 3], ["body", "본문", 18] ] as const).map(([key, label, rows]) => (
            <label key={key} className="grid gap-1 text-sm font-semibold">{label}
              {key === "body" && <span className="font-normal text-slate-600">빈 줄로 문단을 구분합니다. 소제목은 ##, 목록은 -, 이미지는 ![대체 텍스트](/images/파일.webp) 형식을 사용합니다.</span>}
              <textarea className={inputClass} rows={rows} value={draft[key]} onChange={(event) => change(key, event.target.value)} />
            </label>
          ))}
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" disabled={busy} className="min-h-11 rounded-md bg-[#2457C5] px-5 font-semibold !text-white disabled:opacity-50">저장</button>
            {draft.updatedAt && <p className="text-sm text-slate-600">수정일 {draft.updatedAt.slice(0, 10)}</p>}
          </div>
        </form>
      </div>
    </main>
  );
}
