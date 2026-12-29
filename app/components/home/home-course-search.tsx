"use client";

import { useEffect, useId, useRef } from "react";
import { scrollListTo, useCourseSearch } from "@/app/components/use-course-search";
import { searchCourses } from "@/lib/course/header-course-search";
import { COURSE_SEARCHED_EVENT } from "@/lib/course/home-picker-types";
import { siteInfo } from "@/lib/site-info";
import styles from "./home-course-search.module.css";

const LIMIT = 5;
const find = (value: string) => {
  const { results, ...rest } = searchCourses(value);
  return { ...rest, results: results.slice(0, LIMIT) };
};

/** `prices`: the lowest price of each course, from the product catalog. */
export default function HomeCourseSearch({ prices }: { prices: Record<string, string> }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  function apply(courseId: string) {
    search.change("");
    search.close();
    input.current?.blur();
    window.dispatchEvent(new CustomEvent(COURSE_SEARCHED_EVENT, { detail: { courseId } }));
  }
  const search = useCourseSearch({
    root,
    count: (text) => find(text).results.length,
    onSelect: (index) => {
      const { course } = find(search.value).results[index];
      if (prices[course.id]) apply(course.id);
      else window.location.assign(course.href);
    },
    onEnter: showFirst,
    onMove: (index) => scrollListTo(list.current, document.getElementById(`${id}-row-${index}`)),
  });
  const { value, open, active } = search;
  const { results, note, onlyNoise } = open ? find(value) : { results: [], note: "", onlyNoise: false };

  // Enter or 찾기 keeps the list and marks the first result; it never opens a page or a payment.
  function showFirst() {
    input.current?.focus({ preventScroll: true });
    search.setFocused(true);
    if (find(value).results.length) search.move(0);
  }

  // The list ends above the phone's keyboard.
  useEffect(() => {
    if (!open) return;
    const view = window.visualViewport;
    const fit = () => {
      const box = panel.current;
      if (!box) return;
      const bottom = view ? view.offsetTop + view.height : window.innerHeight;
      box.style.maxHeight = `${Math.max(180, Math.min(560, bottom - box.getBoundingClientRect().top - 8))}px`;
    };
    fit();
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    window.addEventListener("scroll", fit, { passive: true });
    return () => {
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      window.removeEventListener("scroll", fit);
    };
  }, [open]);

  return (
    <div className={styles.band} data-open={open || undefined}>
      <div ref={root} role="search" aria-label="메인 교육과정 검색" className={styles.search} data-clarity-mask="true" data-hj-suppress
        onKeyDown={(event) => { if (event.key === "Escape" && open) { search.close(); input.current?.focus({ preventScroll: true }); search.setFocused(false); } }}
        onBlur={(event) => { if (event.relatedTarget && !root.current?.contains(event.relatedTarget as Node)) search.close(); }}>
        <div className={styles.field}>
          <input ref={input} type="text" role="combobox" aria-label="죄명이나 사건으로 교육 찾기" aria-haspopup="grid" aria-autocomplete="list"
            aria-expanded={open && results.length > 0} aria-controls={`${id}-results`} aria-activedescendant={open && active >= 0 ? `${id}-row-${active}` : undefined}
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" maxLength={60}
            placeholder="죄명이나 사건을 입력하세요. 예: 강제추행, 음주운전" {...search.inputProps} />
          {value ? <button type="button" className={styles.clear} aria-label="검색어 지우기" onClick={() => { search.change(""); input.current?.focus(); }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button> : null}
          <button type="button" className={styles.find} onClick={showFirst}>찾기</button>
        </div>
        <p className={styles.srOnly} role="status">{!open ? "" : results.length ? `추천 교육 ${results.length}개. ${note}` : onlyNoise ? "" : "딱 맞는 전용 교육을 찾지 못했어요."}</p>
        {open ? <div ref={panel} className={styles.panel}>
          {note ? <p className={styles.note}>{note}</p> : null}
          {results.length ? <div ref={list} id={`${id}-results`} role="grid" aria-label="추천 교육" className={styles.results}>
            {results.map(({ course, keyword, note: courseNote }, index) => {
              const pickable = prices[course.id];
              return <div key={course.id} id={`${id}-row-${index}`} role="row" aria-selected={active === index} className={styles.row}>
                <div role="gridcell" className={styles.text}>
                  <strong>{course.title}</strong>
                  <span>&lsquo;{keyword}&rsquo; 관련 교육{pickable ? <> · <b>{pickable}부터</b></> : null}</span>
                  {courseNote ? <em>{courseNote}</em> : null}
                </div>
                <div role="gridcell" className={styles.actions}>
                  {pickable ? <button type="button" className={styles.apply} aria-label={`${course.title} 신청하기`} onClick={() => apply(course.id)}>신청하기</button> : null}
                  <a href={course.href} className={styles.detail} aria-label={`${course.title} 자세히 보기`}>자세히 보기</a>
                </div>
              </div>;
            })}
          </div> : onlyNoise ? <p className={styles.empty}>죄명이나 사건 이름을 입력해 주세요. 예: 강제추행, 음주운전</p> : <div className={styles.none}>
            <p>딱 맞는 전용 교육을 찾지 못했어요. 준법의식 교육을 보거나 전화로 문의해 주세요.</p>
            <div className={styles.noneLinks}>
              <a href="/courses/legal-compliance-awareness/" className={styles.detail}>준법의식 교육 보기</a>
              <a href="/courses/" className={styles.detail}>전체 교육 보기</a>
              <a href={siteInfo.supportPhoneHref} className={styles.detail}>전화 {siteInfo.supportPhone}</a>
            </div>
          </div>}
        </div> : null}
      </div>
    </div>
  );
}
