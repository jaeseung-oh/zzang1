"use client";

import { useRef } from "react";
import styles from "./home.module.css";

export type Sample = { title: string; src: string; original: string; alt: string; width: number; height: number };

// A link to the original image that opens it in a dialog; without JavaScript the link itself works.
export default function SampleImage({ sample, eager = false, priority = false, className = "" }: { sample: Sample; eager?: boolean; priority?: boolean; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <a href={sample.original} className={`${styles.sample} ${className}`} aria-label={`${sample.title} 견본 크게 보기`}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || !dialog.current?.showModal) return;
          event.preventDefault();
          const image = dialog.current.querySelector("img");
          if (image && !image.src) image.src = sample.original;
          dialog.current.showModal();
        }}>
        <img src={sample.src} alt={sample.alt} width={sample.width} height={sample.height} decoding="async"
          loading={eager ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} />
      </a>
      <dialog ref={dialog} className={styles.dialog} aria-label={`${sample.title} 견본`} onClick={() => dialog.current?.close()}>
        <button type="button" className={styles.dialogClose}>닫기</button>
        {/* The original loads only when the dialog opens. */}
        <img alt={sample.alt} width={sample.width} height={sample.height} />
      </dialog>
    </>
  );
}
