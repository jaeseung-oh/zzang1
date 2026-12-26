"use client";

import { useId, useState } from "react";
import type { User } from "firebase/auth";
import { BIRTH_DATE_ERROR, formatBirthDateInput, parseBirthDate, readableBirthDate } from "@/lib/birth-date";
import { getAuthApiBaseUrl } from "@/lib/auth/naver-login";
import { saveMemberIdentity } from "@/lib/firebase/user-profile";
import styles from "./flow.module.css";

/** Saves to the member profile, then tells the server ledger (a failed ledger call never undoes the save). */
export async function saveIdentity(user: User, identity: { birthDate: string; name?: string }) {
  const saved = await saveMemberIdentity({ uid: user.uid, email: user.email, provider: user.providerData[0]?.providerId, ...identity });
  const base = getAuthApiBaseUrl();
  if (base) {
    await fetch(base + "/api/ledger/member-event", {
      method: "POST",
      headers: { Authorization: "Bearer " + (await user.getIdToken()), "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "profile_updated", loginId: user.email || null, birthDate: identity.birthDate, name: saved.realName, phone: saved.phoneNumber, provider: user.providerData[0]?.providerId || null, agreements: null }),
      cache: "no-store",
    }).then((response) => { if (!response.ok) console.error("[profile:birth-date-ledger-failed]", response.status); })
      .catch((error) => console.error("[profile:birth-date-ledger-failed]", error));
  }
  return saved;
}

/** The member may correct the birth date: 8 digits, a real date, shown large and asked once more before saving. */
export default function BirthDateEditor({ user, value, onSaved, disabled = false }: { user: User; value: string; onSaved: (birthDate: string) => void; disabled?: boolean }) {
  const inputId = useId();
  const [stage, setStage] = useState<"view" | "edit" | "confirm">("view");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const parsed = parseBirthDate(draft);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await saveIdentity(user, { birthDate: parsed });
      onSaved(parsed);
      setStage("view");
    } catch (saveError) {
      console.error("[profile:birth-date-save-failed]", saveError);
      setError("저장하지 못했습니다. 잠시 후 다시 눌러 주세요.");
    } finally {
      setSaving(false);
    }
  };

  if (stage === "view") {
    return (
      <div className={styles.identityRow}>
        <span><span className={styles.identityLabel}>생년월일</span> <strong>{value ? readableBirthDate(value) : "아직 없어요"}</strong></span>
        <button type="button" className={styles.smallButton} disabled={disabled} onClick={() => { setDraft(value); setError(""); setStage("edit"); }}>생년월일 {value ? "고치기" : "적기"}</button>
      </div>
    );
  }

  return (
    <div className={styles.editBox}>
      {stage === "edit" ? (
        <>
          <label htmlFor={inputId} className={styles.label}>생년월일 8자리</label>
          <input id={inputId} className={styles.input} inputMode="numeric" autoComplete="bday" placeholder="19900101" maxLength={10} value={draft} autoFocus aria-invalid={Boolean(error)} aria-describedby={error ? inputId + "-error" : undefined} onChange={(event) => { setDraft(formatBirthDateInput(event.target.value)); setError(""); }} />
          {error ? <p id={inputId + "-error"} role="alert" className={styles.fieldError}>{error}</p> : null}
          <div className={styles.buttonPair}>
            <button type="button" className={styles.smallButton} onClick={() => setStage("view")}>그만두기</button>
            <button type="button" className={styles.blueButton} onClick={() => { if (parsed) setStage("confirm"); else setError(BIRTH_DATE_ERROR); }}>다음</button>
          </div>
        </>
      ) : (
        <div role="group" aria-label="생년월일 확인">
          <p className={styles.confirmDate} aria-live="polite">{readableBirthDate(parsed)}</p>
          <p>이 생년월일이 맞나요? 수료증에 그대로 들어갑니다.</p>
          {error ? <p role="alert" className={styles.fieldError}>{error}</p> : null}
          <div className={styles.buttonPair}>
            <button type="button" className={styles.smallButton} disabled={saving} onClick={() => setStage("edit")}>다시 적기</button>
            <button type="button" className={styles.blueButton} disabled={saving} autoFocus onClick={() => void save()}>{saving ? "저장 중..." : "맞아요, 저장하기"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
