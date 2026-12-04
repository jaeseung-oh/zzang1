"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import styles from "./course-guide-link.module.css";

type Props = ComponentProps<typeof Link> & { tooltip?: string };

export default function CourseGuideLink({ tooltip, children, ...props }: Props) {
  const id = useId();
  const anchor = useRef<HTMLAnchorElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showHover, setShowHover] = useState(false);
  const [mounted, setMounted] = useState(false);
  const open = Boolean(tooltip && !dismissed && (focused || (hovered && showHover)));

  useEffect(() => {
    if (!hovered) return;
    const timer = window.setTimeout(() => setShowHover(true), 180);
    return () => window.clearTimeout(timer);
  }, [hovered]);

  useLayoutEffect(() => {
    if ((!open && !mounted) || !tooltip) return;
    if (!mounted) {
      setMounted(true);
      return;
    }
    if (!open) return;
    const link = anchor.current;
    const tip = bubble.current;
    if (!link || !tip) return;

    function updatePosition() {
      if (!link || !tip) return;
      const rect = link.getBoundingClientRect();
      const inView = rect.width > 0 && rect.bottom > 0 && rect.top < document.documentElement.clientHeight;
      tip.hidden = !inView;
      if (!inView) return;
      const { offsetWidth: width, offsetHeight: height } = tip;
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;
      const left = Math.max(8, Math.min(rect.left + (rect.width - width) / 2, viewportWidth - width - 8));
      const above = rect.top - height - 8;
      const top = above >= 8 ? above : Math.min(rect.bottom + 8, viewportHeight - height - 8);
      tip.style.left = `${left}px`;
      tip.style.top = `${Math.max(8, top)}px`;
    }

    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setDismissed(true);
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("keydown", onEscape);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("keydown", onEscape);
    };
  }, [mounted, open, tooltip]);

  return (
    <>
      <Link
        {...props}
        ref={anchor}
        aria-describedby={tooltip ? id : undefined}
        onPointerEnter={(event) => {
          if (!tooltip || event.pointerType !== "mouse") return;
          setDismissed(false);
          setHovered(true);
        }}
        onPointerLeave={() => {
          setHovered(false);
          setShowHover(false);
        }}
        onFocus={(event) => {
          if (!tooltip || !event.currentTarget.matches(":focus-visible")) return;
          setDismissed(false);
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
      >
        {children}
      </Link>
      {tooltip && (mounted ? createPortal(
        <span ref={bubble} id={id} role="tooltip" className={styles.tooltip} data-open={open}>{tooltip}</span>,
        document.body,
      ) : <span id={id} role="tooltip" hidden>{tooltip}</span>)}
    </>
  );
}
