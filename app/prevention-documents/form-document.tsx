"use client";

import type { User } from "firebase/auth";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import DocumentOutput from "@/app/components/flow/document-output";
import styles from "@/app/components/flow/flow.module.css";
import { type PreventionDocumentDefinition, type PreventionDocumentIdentity } from "@/lib/course/prevention-documents";
import { planQuestions } from "@/lib/course/submission-forms";
import { PT, type A4Page } from "@/lib/documents/a4";
import { DOCUMENT_FONT, createA4Pdf, loadDocumentFont, loadPngDataUrl, type DocumentFont } from "@/lib/documents/a4-pdf";
import { buildReference, buildRuledSheet, buildSubmission, formFileNames, REFERENCE_BANNER, type FormInput, type FormKind } from "@/lib/documents/prevention-paper";
import { externalBrowserHref, inAppBrowserName } from "@/lib/payment/portone";
import { getSubmissionBody, readBlanks, type BlankInput, type BodyBlock } from "@/lib/documents/submission-body";
import { blankGuides, writingGuides, type GuidePlace } from "@/lib/course/writing-guides";
import form from "./form-document.module.css";

const hasBlanks = (block?: BodyBlock) => Boolean(block && "text" in block && readBlanks(block.text));
/** The title a line with blanks stands under. */
const placeName = (blocks: BodyBlock[], index: number) => {
  const above = blocks.slice(0, index).reverse().find((block) => block.type === "heading");
  return above && "text" in above ? above.text.replace(/^\d+\.\s*/, "") : "빈칸";
};

type Variant = "submission" | "handwriting" | "reference";
type Action = "print" | "pdf" | "share";

const LOGO = "/images/brand/logo-512.png";
const variants: { id: Variant; title: string; note: string; file: string }[] = [
  { id: "submission", title: "제출용 서식", note: "본문이 모두 채워져 있습니다. 날짜와 서명을 적으세요.", file: "제출용" },
  { id: "handwriting", title: "자필로 쓰기", note: "참고용 예시와 줄이 있는 빈 종이가 함께 나옵니다.", file: "자필용" },
  { id: "reference", title: "참고용 예시", note: "읽어 보는 자료입니다. 제출하지 마세요.", file: "참고용" },
];

// @page margin 0 leaves the browser no room for its own page address and date.
const printStyles = `
  .a4-print { display: none; }
  @page { size: A4 portrait; margin: 0; }
  @media print {
    html, body { width: auto !important; min-width: 0 !important; height: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; background: #fff !important; }
    body > *:not(.a4-print) { display: none !important; }
    body > .a4-print { display: block !important; }
    .a4-print svg { display: block; width: 100%; height: auto; max-height: 296.5mm; break-after: page; break-inside: avoid; }
    .a4-print svg:last-child { break-after: auto; }
  }
`;

/** Which documents have shown the notice since this login; only document names are kept, never what was written. */
function readShown(user: User | null) {
  const login = user?.metadata?.lastSignInTime || "";
  const key = "resetedu:output-guide:" + (user?.uid || "");
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null") as { login: string; documents: string[] } | null;
    return { key, login, documents: saved && saved.login === login ? saved.documents : [] };
  } catch { return { key, login, documents: [] as string[] }; }
}
function rememberShown(user: User | null, documentId: string) {
  const { key, login, documents } = readShown(user);
  try { localStorage.setItem(key, JSON.stringify({ login, documents: [...new Set([...documents, documentId])] })); } catch { /* the notice is then shown again */ }
}

function A4Svg({ page, label }: { page: A4Page; label?: string }) {
  return (
    <svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" role={label ? "img" : undefined} aria-label={label} style={{ fontFamily: DOCUMENT_FONT, fontKerning: "none" }}>
      {page.map((op, index) => op.kind === "text" ? <text key={index} x={op.x} y={op.y} fontSize={op.size * PT} fill={op.color} stroke={op.bold ? op.color : undefined} strokeWidth={op.bold ? op.size * PT * 0.035 : undefined} style={{ whiteSpace: "pre" }}>{op.text}</text>
        : op.kind === "line" ? <line key={index} x1={op.x1} y1={op.y1} x2={op.x2} y2={op.y2} stroke={op.color} strokeWidth={op.width} />
        : op.kind === "rect" ? <rect key={index} x={op.x} y={op.y} width={op.w} height={op.h} fill={op.fill || "none"} stroke={op.stroke} strokeWidth={op.width} />
        : <image key={index} x={op.x} y={op.y} width={op.w} height={op.h} href={op.src} />)}
    </svg>
  );
}

function saveFile(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function InAppNotice() {
  const [state, setState] = useState<{ name: string; href: string } | null>(null);
  const [copied, setCopied] = useState("");
  useEffect(() => {
    const name = inAppBrowserName(navigator.userAgent);
    if (name) setState({ name, href: externalBrowserHref(navigator.userAgent, window.location.href) });
  }, []);
  if (!state) return null;
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied("주소를 복사했습니다. 인터넷 앱의 주소창에 붙여 넣으세요."); }
    catch { setCopied("복사하지 못했습니다. 메뉴에서 ‘다른 브라우저로 열기’를 눌러 주세요."); }
  };
  return (
    <div className={styles.noticeBox}>
      <p><strong>{state.name} 안에서는 인쇄나 저장이 안 될 수 있습니다.</strong> 쓰기 전에 크롬, 사파리 같은 인터넷 앱에서 열어 주세요. 화면의 메뉴(⋮ 또는 공유 단추)에서 ‘다른 브라우저로 열기’를 눌러도 됩니다. 로그인은 다시 해야 합니다.</p>
      <div className={styles.buttonPair}>
        {state.href ? <a className={styles.blueButton} href={state.href}>인터넷 앱으로 열기</a> : null}
        <button type="button" className={styles.smallButton} onClick={() => void copy()}>주소 복사</button>
      </div>
      <p role="status">{copied}</p>
    </div>
  );
}

type Props = {
  document: PreventionDocumentDefinition & { kind: FormKind };
  identity: PreventionDocumentIdentity;
  user: User | null;
  /** From a link that asks for output right away. */
  autoOutput: "print" | "pdf" | "";
  /** Records that a document was printed or saved. Nothing the member wrote is passed on. */
  onOutput: (action: "print" | "pdf") => void;
  referencePreview: ReactNode;
};

/** One written document: fill it in, then print or save the form to hand in, the ruled sheet or the example. */
export default function FormDocument({ document: item, identity, user, autoOutput, onOutput, referencePreview }: Props) {
  const id = useId();
  const body = useMemo(() => getSubmissionBody(item.category, item.kind), [item.category, item.kind]);
  const checks = body.checks;
  const [editing, setEditing] = useState(false);
  const learned = body.blocks.some((block) => "text" in block && /교육(?:을 통해|에서 (?:배운|배우)|과 )|학습하였/.test(block.text));
  // Kept in memory only, by document: closing the page clears everything.
  const [inputs, setInputs] = useState<Record<string, FormInput>>({});
  const input = useMemo<FormInput>(() => inputs[item.id] || {
    name: identity.name, birthDate: readableDate(identity.birthDate), answers: ["", "", ""], edits: {}, blanks: {},
    checks: checks.map(() => ({ done: "" as const, note: "" })), extra: "", promise: "", promiseLines: true,
  }, [inputs, item.id, identity.name, identity.birthDate, checks]);
  const change = (next: Partial<FormInput>) => setInputs((current) => ({ ...current, [item.id]: { ...input, ...next } }));
  const changeCheck = (index: number, next: Partial<FormInput["checks"][number]>) => change({ checks: input.checks.map((check, at) => at === index ? { ...check, ...next } : check) });

  const [variant, setVariant] = useState<Variant>("submission");
  // Another document starts at its own form at once: in an effect the last choice would be on screen for a moment.
  const [openedId, setOpenedId] = useState(item.id);
  if (openedId !== item.id) { setOpenedId(item.id); setVariant("submission"); }
  // Counts choices made on the screen, not in the notice, so a file asked for in the notice is still sent.
  const [picked, setPicked] = useState(0);
  const [font, setFont] = useState<DocumentFont | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"" | "pdf" | "share">("");
  const [shown, setShown] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const answer = useRef<((choice: Variant | null) => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError("");
    loadDocumentFont().then((loaded) => { if (!cancelled) setFont(loaded); }).catch((loadError) => {
      console.error("[prevention-documents:font]", loadError);
      if (!cancelled) setError("서류 글꼴을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.");
    });
    return () => { cancelled = true; };
  }, [attempt]);
  useEffect(() => { setShown(readShown(user).documents.includes(item.id)); }, [user, item.id]);

  const build = useCallback((which: Variant) => {
    if (!font) return { pages: [] as A4Page[], missing: [] as string[] };
    if (which === "submission") return buildSubmission(font, item.category, item.kind, item.title, input);
    const reference = buildReference(font, item.category, item.kind, identity, LOGO);
    if (which === "reference") return reference;
    return { pages: [...reference.pages, ...buildRuledSheet(font, item.kind, item.title).pages], missing: [] };
  }, [font, item, input, identity]);
  const paper = useMemo(() => build(variant), [build, variant]);
  const fileName = (which: Variant) => `${formFileNames[item.kind]}_${variants.find((entry) => entry.id === which)!.file}`;

  const makeFile = async (which: Variant) => {
    if (!font) return null;
    const images: Record<string, string> = which === "submission" ? {} : { [LOGO]: await loadPngDataUrl(LOGO) };
    return new File([createA4Pdf(font, build(which).pages, images)], fileName(which) + ".pdf", { type: "application/pdf" });
  };

  /** The notice comes up once for each document after a login; after that the output starts at once. */
  const choose = () => new Promise<Variant | null>((resolve) => {
    if (variant !== "submission" || readShown(user).documents.includes(item.id) || shown) { resolve(variant); return; }
    answer.current = resolve;
    dialog.current?.showModal();
  });
  const settle = (choice: Variant | null) => {
    if (choice) { rememberShown(user, item.id); flushSync(() => { setShown(true); setVariant(choice); }); }
    dialog.current?.close();
    answer.current?.(choice);
    answer.current = null;
  };

  const print = (which: Variant) => {
    if (typeof window.print !== "function") { setError("이 앱에서는 인쇄가 안 됩니다. 크롬이나 사파리 같은 인터넷 앱에서 열어 주세요."); return; }
    onOutput("print");
    const title = document.title;
    document.title = fileName(which);
    const restore = () => { document.title = title; };
    window.addEventListener("afterprint", restore, { once: true });
    window.setTimeout(restore, 60000);
    window.print();
  };
  const output = async (action: Action): Promise<File | null> => {
    if (!font || busy) return null;
    setError("");
    const choice = await choose();
    if (!choice) return null;
    if (action === "print") { print(choice); return null; }
    setBusy(action);
    try {
      const file = await makeFile(choice);
      if (file && action === "pdf") saveFile(file);
      if (file) onOutput("pdf");
      return file;
    } catch (outputError) {
      console.error("[prevention-documents:pdf]", outputError instanceof Error ? outputError.name : "error");
      setError("PDF를 만들지 못했습니다. 다시 눌러 주세요.");
      return null;
    } finally { setBusy(""); }
  };

  const started = useRef("");
  useEffect(() => {
    if (!font || !autoOutput || started.current === item.id) return;
    started.current = item.id;
    void output(autoOutput);
  });

  const guides = writingGuides[item.category];
  const changeBlank = (index: number, next: Partial<BlankInput>) => change({ blanks: { ...input.blanks, [index]: { ...(input.blanks[index] || { picks: [], values: [] }), ...next } } });

  // Every place to write, in the order of the text, with how to write it for this case.
  const places = body.blocks.flatMap((block, index) => block.type === "own" ? [{ index, name: planQuestions[block.field].heading }]
    : block.type === "checks" ? [{ index, name: "점검표" }] : block.type === "promise" ? [{ index, name: "나의 다짐" }]
      : hasBlanks(block) && !hasBlanks(body.blocks[index - 1]) ? [{ index, name: placeName(body.blocks, index) }] : []);
  const placeId = (index: number) => `${id}-place-${index}`;
  const go = (index: number) => {
    const target = document.getElementById(placeId(index));
    target?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    target?.querySelector<HTMLElement>("textarea, input")?.focus({ preventScroll: true });
  };
  const goPaper = () => document.getElementById(id + "-paper")?.scrollIntoView({ block: "start" });

  const area = (key: GuidePlace, label: string, value: string, set: (value: string) => void) => <div className={form.write}>
    <label><span className={styles.label}>{label}</span>
      <textarea className={`${styles.input} ${form.area}`} rows={4} maxLength={1500} value={value} aria-describedby={`${id}-${key}`} autoComplete="off" spellCheck={false} onChange={(event) => set(event.target.value)} /></label>
    <div id={`${id}-${key}`} className={form.guide}><p><b>이렇게 쓰세요</b> {guides[key].how}</p><p><b>예</b> {guides[key].example}</p></div>
  </div>;

  const blankLine = (index: number, line: NonNullable<ReturnType<typeof readBlanks>>) => {
    const filled = input.blanks[index];
    const setValue = (at: number, value: string) => changeBlank(index, { values: line.pieces.slice(1).map((_, place) => place === at ? value : filled?.values[place] || "") });
    return <fieldset className={form.blank}>
      <legend>{line.label}</legend>
      {blankGuides[line.label] ? <p className={styles.hint}>{blankGuides[line.label]}</p> : null}
      {line.choices.length ? <div className={form.checkRow}>{line.choices.map((choice) => <label key={choice} className={form.option}><input type="checkbox" checked={filled?.picks.includes(choice) || false}
        onChange={(event) => changeBlank(index, { picks: event.target.checked ? [...(filled?.picks || []), choice] : (filled?.picks || []).filter((old) => old !== choice) })} /> {choice}</label>)}</div> : null}
      <div className={form.blankRow}>{line.pieces.slice(1).map((after, at) => {
        const name = at && !line.pieces[at].includes(" / ") ? "" : line.pieces[at].split(" / ").pop()!.trim();
        const unit = after.split(" / ")[0].trim();
        return <label key={at} className={unit ? form.short : form.wide}>{name ? <span>{name}</span> : null}
          <input className={styles.input} aria-label={[line.label, name, unit].filter(Boolean).join(" ")} inputMode={unit ? "decimal" : undefined} maxLength={unit ? 8 : 200} value={filled?.values[at] || ""} autoComplete="off" spellCheck={false} onChange={(event) => setValue(at, event.target.value)} />
          {unit ? <span>{unit}</span> : null}</label>;
      })}</div>
    </fieldset>;
  };

  const checkTable = <div className={form.write}>
    <p className={styles.label}>점검표</p>
    <p className={styles.hint}>실제로 한 것만 표시하세요. 비워 두면 손으로 표시할 수 있는 칸으로 나옵니다.</p>
    <ol className={form.checks}>
      {checks.map((check, index) => <li key={check}>
        <fieldset>
          <legend>{index + 1}. {check}</legend>
          <div className={form.checkRow}>
            {([["yes", "예"], ["no", "아니오"], ["", "비워 두기"]] as const).map(([value, label]) => <label key={value} className={form.option}><input type="radio" name={`${id}-${item.id}-${index}`} checked={input.checks[index].done === value} onChange={() => changeCheck(index, { done: value })} /> {label}</label>)}
          </div>
          <input className={styles.input} aria-label={`${index + 1}번 언제, 어떻게`} placeholder="언제, 어떻게 (선택)" maxLength={60} value={input.checks[index].note} autoComplete="off" spellCheck={false} onChange={(event) => changeCheck(index, { note: event.target.value })} />
        </fieldset>
      </li>)}
    </ol>
    {area("extra", "그 밖에 실천할 내용 (선택)", input.extra, (extra) => change({ extra }))}
  </div>;

  const bodyPart = (block: BodyBlock, index: number) => {
    if (block.type === "own") return area(planQuestions[block.field].id, `${block.field + 1}. ${planQuestions[block.field].question}`, input.answers[block.field], (value) => change({ answers: input.answers.map((old, at) => at === block.field ? value : old) }));
    if (block.type === "checks") return checkTable;
    if (block.type === "promise") return <>
      {area("promise", "나의 다짐 (선택)", input.promise, (promise) => change({ promise }))}
      {input.promise.trim() ? null : <label className={styles.checkRow}><input type="checkbox" checked={input.promiseLines} onChange={(event) => change({ promiseLines: event.target.checked })} /><span>비워 두면 손으로 쓰는 줄 3개 넣기</span></label>}
    </>;
    if (block.type === "table") return <div className={form.tableScroll} tabIndex={0} role="region" aria-label="본문 표"><table><thead><tr>{block.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead><tbody>{block.rows.map((row, at) => <tr key={at}>{row.map((cell, place) => <td key={place}>{cell}</td>)}</tr>)}</tbody></table></div>;
    if (block.type === "heading") return <h3 className={form.bodyHeading}>{block.text}</h3>;
    if (block.type === "sub") return <p className={form.bodySub}>{block.text}</p>;
    const line = readBlanks(block.text);
    if (line) return blankLine(index, line);
    if (editing) return <textarea className={`${styles.input} ${form.bodyText}`} aria-label={`본문 ${index + 1}`} rows={Math.min(8, Math.ceil(block.text.length / 34) + 1)} maxLength={2000}
      value={input.edits[index] ?? block.text} autoComplete="off" spellCheck={false} onChange={(event) => change({ edits: { ...input.edits, [index]: event.target.value } })} />;
    const text = (input.edits[index] ?? block.text).trim();
    return text ? <p className={block.type === "bullet" ? form.bodyBullet : undefined}>{text}</p> : null;
  };

  return <>
    <style>{printStyles}</style>
    <InAppNotice />
    <section className={styles.card}>
      <h2>서류 쓰기</h2>
      <p className={styles.noticeBox}>창을 닫거나 새로고침하면 쓴 내용이 사라집니다. 쓴 내용은 이 기기에서만 쓰고, 저장하거나 보내지 않습니다.</p>
      <div className={`${styles.fields} ${styles.twoFields}`}>
        <label><span className={styles.label}>이름</span><input className={styles.input} value={input.name} maxLength={60} autoComplete="off" spellCheck={false} onChange={(event) => change({ name: event.target.value })} /></label>
        <label><span className={styles.label}>생년월일</span><input className={styles.input} value={input.birthDate} maxLength={20} autoComplete="off" onChange={(event) => change({ birthDate: event.target.value })} /></label>
      </div>
      <p className={styles.hint}>여기서 고친 이름과 생년월일은 이 서류에만 들어갑니다. 회원정보와 수료증은 바뀌지 않습니다.</p>

      <p>본문은 이미 채워져 있습니다. 파란 칸에 내 이야기만 넣으면 아래에 완성본이 바로 나옵니다. 비워 둔 칸은 손으로 쓸 수 있게 나옵니다.</p>
      <nav className={form.places} aria-label="직접 쓰는 칸">
        {places.map((place) => <button key={place.index} type="button" className={styles.smallButton} onClick={() => go(place.index)}>{place.name}</button>)}
        <button type="button" className={styles.smallButton} onClick={goPaper}>완성본 보기</button>
      </nav>
      <p className={styles.hint}>내 상황과 다른 문장은 고치거나 지우세요. 예는 그대로 베끼지 말고 내 사실로 바꿔 쓰세요.</p>
      <div className={form.places}>
        <button type="button" className={styles.smallButton} aria-pressed={editing} onClick={() => setEditing(!editing)}>{editing ? "본문 고치기 마치기" : "본문 고치기"}</button>
        {Object.keys(input.edits).length ? <button type="button" className={styles.smallButton} onClick={() => change({ edits: {} })}>원래 본문으로 되돌리기</button> : null}
      </div>
      <div className={form.body}>
        {body.blocks.map((block, index) => {
          const at = places.findIndex((place) => place.index === index);
          const next = places[at + 1];
          const single = block.type === "own" || block.type === "checks" || block.type === "promise";
          return <div key={index} id={at < 0 ? undefined : placeId(index)} className={at < 0 ? undefined : form.place}>
            {bodyPart(block, index)}
            {single ? <button type="button" className={`${styles.smallButton} ${form.next}`} onClick={() => next ? go(next.index) : goPaper()}>{next ? `다음 칸: ${next.name}` : "완성본 보기"}</button> : null}
          </div>;
        })}
      </div>
    </section>

    <section className={styles.card}>
      <h2 id={id + "-paper"} className={form.place}>완성본 뽑기</h2>
      <fieldset className={styles.choices}>
        <legend className={styles.srOnly}>무엇을 뽑을까요</legend>
        {variants.map((entry) => <label key={entry.id} className={styles.choice}>
          <input type="radio" name={id + "-variant"} checked={variant === entry.id} onChange={() => { setVariant(entry.id); setPicked(picked + 1); }} />
          <span className={styles.choiceBody}><span className={styles.choiceHead}>{entry.title}</span><span className={styles.choiceNote}>{entry.note}</span></span>
        </label>)}
      </fieldset>
      {learned ? <p className={styles.hint}>‘교육에서 배웠다’는 문장이 들어 있습니다. 교육을 들은 뒤 내세요.</p> : null}
      {shown ? <p className={styles.hint}>가능하면 A4용지에 자필로, 내 말로 옮겨 쓰세요. 사실과 다른 내용은 쓰지 마세요.</p> : null}
      {paper.missing.length ? <p className={styles.noticeBox} role="status">서류 글꼴에 없는 글자는 빠집니다: {paper.missing.join(" ")}</p> : null}
      {error ? <p className={styles.errorBox} role="alert">{error}</p> : null}
      {!font && error ? <button type="button" className={styles.smallButton} onClick={() => setAttempt(attempt + 1)}>다시 불러오기</button> : null}
      <DocumentOutput documentKey={item.id + picked + JSON.stringify(input)} disabled={!font} busy={busy} onPrint={() => void output("print")} onPdf={() => void output("pdf")} makeFile={() => output("share")} />
    </section>

    <h2 className={styles.section}>{variant === "submission" ? "완성본" : "미리보기"}</h2>
    {variant !== "submission" ? <p className={form.banner}>{REFERENCE_BANNER}</p> : null}
    {variant !== "submission" ? <div className={form.reference}>{referencePreview}</div> : null}
    {variant !== "reference" ? <div className={form.sheets}>
      {font ? (variant === "submission" ? paper.pages : paper.pages.slice(-1)).map((page, index) => <A4Svg key={index} page={page} label={variant === "submission" ? `${item.title} 제출용 ${index + 1}쪽` : `${item.title} 줄이 있는 빈 종이`} />) : <p role="status">서류를 준비하고 있습니다.</p>}
    </div> : null}

    <dialog ref={dialog} className={form.dialog} aria-labelledby={id + "-notice"} onCancel={(event) => { event.preventDefault(); settle(null); }}>
      <button type="button" className={form.close} aria-label="닫기" onClick={() => settle(null)}>×</button>
      <h2 id={id + "-notice"}>서명만 해서 내기 전에, 잠깐만요</h2>
      <p>가능하면 A4용지에 자필로 옮겨 쓰세요.</p>
      <p>내 사건에 있었던 일, 그때의 마음, 앞으로 바꿀 행동을 내 말로 적어야 나의 반성이 담깁니다.</p>
      <ul>
        <li>예시문을 그대로 베끼지 말고, 사실과 다른 내용은 쓰지 마세요.</li>
        <li>혐의를 다투고 있거나 사건 내용을 어떻게 써야 할지 모르겠다면, 제출 전에 변호사와 상의하세요.</li>
      </ul>
      <div className={form.dialogButtons}>
        <button type="button" onClick={() => settle("handwriting")}>자필로 쓸게요</button>
        <button type="button" onClick={() => settle("submission")}>이 서식으로 출력할게요</button>
      </div>
    </dialog>
    {createPortal(<div className="a4-print" aria-hidden="true">{paper.pages.map((page, index) => <A4Svg key={index} page={page} />)}</div>, document.body)}
  </>;
}

function readableDate(value: string) {
  const parts = value.match(/^(\d{4})-?(\d{2})-?(\d{2})$/);
  return parts ? `${parts[1]}년 ${Number(parts[2])}월 ${Number(parts[3])}일` : value;
}
