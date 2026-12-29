import { useEffect, useRef, useState, type CompositionEvent, type KeyboardEvent, type RefObject } from "react";

type Options = {
  root: RefObject<HTMLElement | null>;
  count: (query: string) => number;
  /** Enter on the highlighted result. */
  onSelect: (index: number) => void;
  /** Enter with nothing highlighted. */
  onEnter?: () => void;
  onMove?: (index: number) => void;
};

// Typing, Korean composition, arrow keys and closing for the course search in the menu and on the home page.
// What is typed names a criminal case: it stays in this component and is never stored, sent or put in the address.
export function useCourseSearch({ root, count, onSelect, onEnter, onMove }: Options) {
  const composing = useRef(false);
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const open = focused && Boolean(value.trim());

  useEffect(() => {
    if (!focused) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) { setFocused(false); setActive(-1); }
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [focused, root]);
  // Coming back to the page with the browser's back button must not show the last search on a shared phone.
  useEffect(() => {
    const clear = () => { setValue(""); setFocused(false); setActive(-1); };
    window.addEventListener("pagehide", clear);
    return () => window.removeEventListener("pagehide", clear);
  }, []);

  const close = () => { setFocused(false); setActive(-1); };
  const move = (index: number) => { setActive(index); onMove?.(index); };
  const change = (text: string) => { setValue(text); setActive(-1); setFocused(true); };
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Enter that only finishes a Korean syllable must not run the search.
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
    const total = open ? count(value) : 0;
    if (event.key === "Escape" && open) {
      // Closes the results only; a second Escape closes the menu.
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (total && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      move(active < 0 ? (direction === 1 ? 0 : total - 1) : (active + direction + total) % total);
    } else if (event.key === "Enter") {
      if (open && active >= 0 && active < total) { event.preventDefault(); onSelect(active); }
      else if (onEnter) { event.preventDefault(); onEnter(); }
    }
  }
  const inputProps = {
    value, onKeyDown,
    onFocus: () => setFocused(true),
    onClick: () => setFocused(true),
    onChange: (event: { target: HTMLInputElement }) => change(event.target.value),
    onCompositionStart: () => { composing.current = true; },
    onCompositionEnd: (event: CompositionEvent<HTMLInputElement>) => { composing.current = false; if (event.currentTarget.value !== value) change(event.currentTarget.value); },
  };
  return { value, open, active, change, close, move, setFocused, inputProps };
}

/** Keeps the highlighted result visible by scrolling the list only, never the page. */
export function scrollListTo(list: HTMLElement | null, item: HTMLElement | null) {
  if (!list || !item) return;
  const row = item.getBoundingClientRect();
  const bounds = list.getBoundingClientRect();
  if (row.top < bounds.top) list.scrollTop += row.top - bounds.top;
  else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
}
