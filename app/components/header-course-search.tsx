"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { normalizeCourseQuery, searchHeaderCourses } from "@/lib/course/header-course-search";
import { CourseIcon } from "./mobile-course-grid";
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

export default function HeaderCourseSearch({ mobile = false, onOpen }: { mobile?: boolean; onOpen: () => void }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const composing = useRef(false);
  const [value, setValue] = useState("");
  const [query, setQuery] = useState("");
  const [compact, setCompact] = useState(false);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const [header, setHeader] = useState<HTMLElement | null>(null);
  const listOpen = focused && Boolean(query.trim());
  const results = listOpen ? searchHeaderCourses(query) : [];

  useEffect(() => {
    if (!compact && !focused) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target) && !field.current?.contains(event.target)) {
        setCompact(false);
        setFocused(false);
        setActive(-1);
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [compact, focused]);

  useEffect(() => {
    if (compact) input.current?.focus();
  }, [compact]);

  function setSearch(text: string) {
    setValue(text);
    if (!composing.current) {
      setQuery(text);
      setActive(-1);
      setFocused(true);
    }
  }

  function close(restoreFocus = false) {
    setFocused(false);
    setCompact(false);
    setActive(-1);
    if (restoreFocus && compact) toggle.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (results.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const index = active < 0 ? (direction === 1 ? 0 : results.length - 1)
        : (active + direction + results.length) % results.length;
      setActive(index);
      const option = document.getElementById(`${id}-option-${index}`);
      const resultsList = list.current;
      if (option && resultsList) {
        const item = option.getBoundingClientRect();
        const bounds = resultsList.getBoundingClientRect();
        if (item.top < bounds.top) resultsList.scrollTop += item.top - bounds.top;
        else if (item.bottom > bounds.bottom) resultsList.scrollTop += item.bottom - bounds.bottom;
      }
    } else if (event.key === "Enter" && active >= 0 && results[active]) {
      event.preventDefault();
      window.location.assign(results[active].href);
    }
  }

  const searchField = (
    <div id={`${id}-field`} ref={field} className={mobile ? styles.mobileField : styles.field}>
      <div className={styles.inputBox}>
        <Icon />
        <input ref={input} type="text" role="combobox" aria-label="교육과정 검색" aria-autocomplete="list" aria-expanded={listOpen}
          aria-controls={`${id}-results`} aria-activedescendant={listOpen && active >= 0 ? `${id}-option-${active}` : undefined}
          autoComplete="off" spellCheck={false} maxLength={120} data-clarity-mask="true" data-hj-suppress
          placeholder="교육명·사건유형 검색" value={value} onFocus={() => { setFocused(true); onOpen(); }}
          onClick={() => setFocused(true)}
          onChange={(event) => setSearch(event.target.value)} onKeyDown={onKeyDown}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={(event) => { composing.current = false; setSearch(event.currentTarget.value); }} />
        {value && <button type="button" data-search-clear className={styles.clear} aria-label="검색어 지우기"
          onClick={() => { setSearch(""); input.current?.focus(); }}><Icon close /></button>}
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

  return <div
    ref={root}
    data-header-course-search
    className={`${styles.search} ${mobile ? styles.mobile : styles.desktop} ${compact ? styles.open : ""}`}
    onBlur={(event) => {
      const destination = event.relatedTarget as Node | null;
      if (!root.current?.contains(destination) && !field.current?.contains(destination)) close();
    }}
  >
    <button ref={toggle} type="button" className={styles.toggle} aria-label={compact ? "교육과정 검색 닫기" : "교육과정 검색 열기"}
      aria-expanded={compact} aria-controls={mobile && !compact ? undefined : `${id}-field`}
      onClick={() => {
        if (compact) close(true);
        else {
          onOpen();
          if (mobile) setHeader(root.current?.closest("header") ?? null);
          setCompact(true);
        }
      }}>
      <Icon close={compact} />
      {mobile ? <span className={styles.toggleText} aria-hidden="true">{compact ? "닫기" : "교육 검색"}</span> : null}
    </button>
    {mobile ? compact && header && createPortal(searchField, header) : searchField}
  </div>;
}
