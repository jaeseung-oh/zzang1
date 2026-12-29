"use client";

import { useId, useRef } from "react";
import { normalizeCourseQuery, searchHeaderCourses } from "@/lib/course/header-course-search";
import { CourseIcon } from "./course-icon";
import { scrollListTo, useCourseSearch } from "./use-course-search";
import styles from "./header-course-search.module.css";

function Icon({ close = false }: { close?: boolean }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    {close ? <path d="m6 6 12 12M18 6 6 18" /> : <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>}
  </svg>;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const pattern = [...normalizeCourseQuery(query)].join("[^\\p{L}\\p{N}]*");
  const match = pattern ? new RegExp(pattern, "iu").exec(text) : null;
  if (!match) return text;
  return <>{text.slice(0, match.index)}<mark className={styles.match}>{match[0]}</mark>{text.slice(match.index + match[0].length)}</>;
}

// Course search inside the full menu (global-site-header.tsx).
export default function HeaderCourseSearch() {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useCourseSearch({
    root,
    count: (text) => searchHeaderCourses(text).length,
    onSelect: (index) => window.location.assign(searchHeaderCourses(search.value)[index].href),
    onMove: (index) => scrollListTo(list.current, document.getElementById(`${id}-option-${index}`)),
  });
  const { value, open: listOpen, active, close } = search;
  const query = value;
  const results = listOpen ? searchHeaderCourses(query) : [];

  const searchField = (
    <div id={`${id}-field`} className={styles.field}>
      <div className={styles.inputBox}>
        <Icon />
        <input ref={input} type="text" role="combobox" aria-label="교육과정 검색" aria-autocomplete="list" aria-expanded={listOpen}
          aria-controls={`${id}-results`} aria-activedescendant={listOpen && active >= 0 ? `${id}-option-${active}` : undefined}
          autoComplete="off" spellCheck={false} maxLength={120} data-clarity-mask="true" data-hj-suppress
          placeholder="교육명·사건유형 검색" {...search.inputProps} />
        {value && <button type="button" data-search-clear className={styles.clear} aria-label="검색어 지우기"
          onClick={() => { search.change(""); input.current?.focus(); }}><Icon close /></button>}
      </div>
      {listOpen && <div className={styles.panel}>
        <p className={styles.status} role="status">
          {results.length ? `관련 추천 교육과정 ${results.length}개` : "일치하는 교육과정이 없습니다."}
        </p>
        <div ref={list} id={`${id}-results`} role="listbox" aria-label="관련 추천 교육과정" className={styles.results}>
          {results.map((course, index) => <a key={course.id} href={course.href} tabIndex={-1}
            id={`${id}-option-${index}`} role="option" aria-selected={active === index} className={styles.result}
            onClick={() => close()}>
            <span className={styles.courseIcon}><CourseIcon id={course.id} /></span>
            <span>
              <strong><Highlight text={course.title} query={query} /></strong>
              <small><Highlight text={course.label || course.cases.join("·") || course.shortTitle} query={query} /></small>
            </span>
            <span aria-hidden="true">›</span>
          </a>)}
        </div>
        {!results.length && <p className={styles.empty}>다른 사건명으로 검색하거나 고객센터에 문의해 주세요.</p>}
        <div className={styles.footer}>
          <a href="/courses/" onClick={() => close()}>전체 교육과정 보기 →</a>
          {!results.length && <a href="/about/#support" onClick={() => close()}>고객지원</a>}
        </div>
      </div>}
    </div>
  );

  return <div ref={root} data-header-course-search className={styles.search}
    onBlur={(event) => { if (!root.current?.contains(event.relatedTarget as Node | null)) close(); }}>
    {searchField}
  </div>;
}
