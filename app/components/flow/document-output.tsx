"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./flow.module.css";

type Props = {
  /** Changes with the document or its contents, so a file kept for sharing is never an earlier one. */
  documentKey: string;
  disabled: boolean;
  busy: "" | "print" | "pdf" | "share";
  onPrint: () => void;
  onPdf: () => void;
  /** Makes the PDF file for the phone's share window. Nothing is uploaded and no public address is made. */
  makeFile: () => Promise<File | null>;
};

export default function DocumentOutput({ documentKey, disabled, busy, onPrint, onPdf, makeFile }: Props) {
  const [canShare, setCanShare] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      const sample = new File(["x"], "sample.pdf", { type: "application/pdf" });
      setCanShare("share" in navigator && "canShare" in navigator && navigator.canShare({ files: [sample] }));
    } catch { setCanShare(false); }
  }, []);
  const documentKeyRef = useRef(documentKey);
  useEffect(() => { documentKeyRef.current = documentKey; setFile(null); setMessage(""); }, [documentKey]);

  const share = async () => {
    setMessage("");
    const ready = file || await makeFile();
    // The document was changed while its file was being made: that file is no longer the one on the screen.
    if (!ready || documentKeyRef.current !== documentKey) return;
    try {
      await navigator.share({ files: [ready], title: ready.name });
      setFile(null);
    } catch (error) {
      if (documentKeyRef.current !== documentKey) return;
      if (error instanceof DOMException && error.name === "AbortError") return;
      // Some phones open the share window only right after a tap, so the finished file waits for one more tap.
      setFile(ready);
      setMessage(file ? "이 휴대폰에서는 보내기 창이 열리지 않습니다. PDF로 저장한 뒤 보내 주세요." : "보낼 파일이 준비됐습니다. 한 번 더 눌러 주세요.");
    }
  };

  return (
    <div className={styles.outputActions}>
      <button type="button" className={styles.yellowButton} disabled={disabled || Boolean(busy)} onClick={onPrint}>{busy === "print" ? "인쇄 준비 중..." : "인쇄하기"}</button>
      <button type="button" className={styles.outlineButton} disabled={disabled || Boolean(busy)} onClick={onPdf}>{busy === "pdf" ? "PDF 만드는 중..." : "PDF로 저장"}</button>
      {canShare ? <button type="button" className={styles.outlineButton} disabled={disabled || Boolean(busy)} onClick={() => void share()}>{busy === "share" ? "파일 만드는 중..." : "다른 곳에 보내기"}</button> : null}
      <p className={styles.small} role="status">{message || "휴대폰에서 인쇄가 안 되면 PDF로 저장한 뒤 집이나 문구점, 주민센터에서 뽑으세요."}</p>
    </div>
  );
}
