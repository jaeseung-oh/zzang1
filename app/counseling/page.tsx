"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { paymentConfig } from "@/lib/payment/config";
import { siteInfo } from "@/lib/site-info";
import {
  COUNSELING_QUESTION_VERSION,
  counselingQuestions,
  counselingSteps,
  LEGACY_COUNSELING_QUESTION_VERSION,
  legacyCounselingQuestions,
  legacyCounselingSteps,
  type CounselingQuestion,
} from "@/lib/counseling/questions";
type Answer = string | string[] | Record<string, unknown> | null;
type Payload = {
  eligible: boolean;
  memberEmail?: string;
  eligibility?: Record<string, string>;
  request?: Record<string, any> | null;
  answers?: Array<{
    question_key: string;
    question_version?: string;
    answer_json: Answer;
  }>;
  followups?: Array<Record<string, any>>;
};
const apiBase = paymentConfig.confirmUrl.replace(
  /\/api\/payments\/confirm$/,
  "",
);
const statusLabels: Record<string, string> = {
  method_required: "상담방식 선택 필요",
  written_draft: "서면상담 작성 중",
  submitted: "상담 접수 완료",
  reviewing: "상담사 검토 중",
  followup_requested: "추가 확인 요청",
  followup_answered: "추가 답변 완료",
  phone_scheduling: "유선상담 일정 확인 중",
  phone_confirmation: "유선 확인 필요",
  completed: "상담완료",
  documents_preparing: "서류 작성 중",
  documents_emailed: "이메일 발송 완료",
  reapplication_allowed: "재신청 가능",
};
async function api(path: string, init: RequestInit = {}) {
  const user = await requireAuthenticatedUser();
  const response = await fetch(apiBase + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.message || "요청을 처리하지 못했습니다.");
  return data;
}
function filled(value: Answer): boolean {
  if (Array.isArray(value)) return value.some((item) => filled(item as Answer));
  if (value && typeof value === "object")
    return Object.values(value).some((item) => filled(item as Answer));
  return String(value || "").trim().length > 0;
}
function completeQuestion(question: CounselingQuestion, value: Answer) {
  if (!question.required) return true;
  if (question.key === "responsibility") {
    const answer = (value || {}) as Record<string, unknown>;
    return (
      String(answer.choice ?? "").length > 0 &&
      String(answer.text ?? "").trim().length > 0
    );
  }
  if (question.key === "prevention_commitments")
    return (
      Array.isArray(value) &&
      value.slice(0, 3).every((item) => String(item || "").trim())
    );
  if (["case_type", "similar_history"].includes(question.key)) {
    const answer = (value || {}) as Record<string, unknown>;
    if (!String(answer.choice || "")) return false;
    const needsText =
      answer.choice === "기타" ||
      [
        "처벌받지는 않았지만 비슷한 행동 경험이 있음",
        "과거 수사·처분·처벌 경험이 있음",
      ].includes(String(answer.choice));
    return !needsText || Boolean(String(answer.text || "").trim());
  }
  if (["cause_factors", "change_actions"].includes(question.key)) {
    const answer = (value || {}) as Record<string, unknown>;
    const choices = Array.isArray(answer.choices) ? answer.choices : [];
    return (
      choices.length > 0 &&
      (!choices.includes("기타") || Boolean(String(answer.text || "").trim()))
    );
  }
  return filled(value);
}
function formatDateInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}
function AnswerSummary({ value }: { value: Answer }) {
  if (!filled(value))
    return <p className="mt-2 text-sm text-slate-500">작성하지 않음</p>;
  if (Array.isArray(value))
    return (
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
        {value.filter(Boolean).join(" / ")}
      </p>
    );
  if (value && typeof value === "object") {
    const labels: Record<string, string> = {
      choice: "선택",
      text: "설명",
      choices: "선택",
      concerns: "현재 걱정",
      emotionalState: "현재 상태",
      mentalHealthTreatment: "상담·진료·약물",
      mentalHealthDetail: "상세내용",
    };
    return (
      <div className="mt-2 space-y-2">
        {Object.entries(value)
          .filter(([, item]) => filled(item as Answer))
          .map(([key, item]) => (
            <div key={key} className="text-sm leading-6">
              <span className="font-bold text-slate-600">
                {labels[key] || key}:{" "}
              </span>
              <span className="whitespace-pre-wrap text-slate-800">
                {Array.isArray(item)
                  ? item.join(" / ")
                  : item && typeof item === "object"
                    ? Object.entries(item)
                        .map(([name, state]) => `${name} ${state}`)
                        .join(" / ")
                    : String(item)}
              </span>
            </div>
          ))}
      </div>
    );
  }
  return (
    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
      {String(value)}
    </p>
  );
}
function QuestionInput({
  question,
  value,
  onChange,
  disabled,
}: {
  question: CounselingQuestion;
  value: Answer;
  onChange: (v: Answer) => void;
  disabled: boolean;
}) {
  const composite = (
    value && typeof value === "object" && !Array.isArray(value) ? value : {}
  ) as { choice?: string; text?: string };
  if (question.type === "date")
    return (
      <div className="mt-3">
        <input
          type="text"
          inputMode="numeric"
          maxLength={10}
          autoComplete="bday"
          value={String(value || "")}
          disabled={disabled}
          onChange={(e) => onChange(formatDateInput(e.target.value))}
          placeholder="예: 19900101"
          className="min-h-12 w-full rounded-xl border p-3"
        />
        <p className="mt-1.5 text-xs font-medium text-slate-500">
          숫자 8자리만 입력하면 날짜 형식으로 자동 변환됩니다.
        </p>
      </div>
    );
  if (question.type === "radio" || question.type === "scale") {
    const opts =
      question.type === "scale"
        ? Array.from({ length: 11 }, (_, i) => String(i))
        : question.options || [];
    return (
      <>
        <div className="mt-3 flex flex-wrap gap-2">
          {opts.map((o) => (
            <label
              key={o}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border bg-white px-3"
            >
              <input
                type="radio"
                disabled={disabled}
                checked={
                  composite.choice === o ||
                  (typeof value === "string" && value === o)
                }
                onChange={() =>
                  onChange(question.allowText ? { ...composite, choice: o } : o)
                }
              />
              {o}
            </label>
          ))}
        </div>
        {question.allowText &&
        (question.key.startsWith("q") ||
          question.type === "scale" ||
          (question.key === "case_type" && composite.choice === "기타") ||
          (question.key === "similar_history" &&
            [
              "처벌받지는 않았지만 비슷한 행동 경험이 있음",
              "과거 수사·처분·처벌 경험이 있음",
            ].includes(composite.choice || ""))) ? (
          <textarea
            rows={4}
            disabled={disabled}
            value={composite.text || ""}
            onChange={(e) => onChange({ ...composite, text: e.target.value })}
            className="mt-3 w-full rounded-xl border p-3"
            placeholder={
              question.type === "scale"
                ? "그렇게 생각하는 이유를 작성해 주세요."
                : question.key === "case_type"
                  ? "기타 사건유형을 입력해 주세요."
                  : "가능한 범위에서 간단히 설명해 주세요."
            }
          />
        ) : null}
      </>
    );
  }
  if (question.type === "checkbox") {
    const checkboxValue = (
      value && typeof value === "object" && !Array.isArray(value) ? value : {}
    ) as { choices?: string[]; text?: string };
    const values = Array.isArray(value) ? value : checkboxValue.choices || [];
    const updateChoices = (next: string[]) =>
      onChange(
        question.key.startsWith("q")
          ? next
          : { ...checkboxValue, choices: next },
      );
    return (
      <div className="mt-3">
        <div className="grid gap-2 sm:grid-cols-2">
          {question.options?.map((o) => (
            <label
              key={o}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-white p-3"
            >
              <input
                type="checkbox"
                disabled={disabled}
                checked={values.includes(o)}
                onChange={() => {
                  if (question.key === "change_actions") {
                    const none = "아직 특별히 실천한 것은 없음";
                    if (o === none)
                      return updateChoices(values.includes(o) ? [] : [none]);
                    return updateChoices([
                      ...values.filter((v) => v !== none && v !== o),
                      ...(values.includes(o) ? [] : [o]),
                    ]);
                  }
                  updateChoices(
                    values.includes(o)
                      ? values.filter((v) => v !== o)
                      : [...values, o],
                  );
                }}
              />
              {o}
            </label>
          ))}
        </div>
        {!question.key.startsWith("q") && values.includes("기타") ? (
          <input
            value={checkboxValue.text || ""}
            onChange={(event) =>
              onChange({
                ...checkboxValue,
                choices: values,
                text: event.target.value,
              })
            }
            className="mt-3 min-h-12 w-full rounded-xl border p-3"
            placeholder="기타 내용을 간단히 입력해 주세요."
          />
        ) : null}
      </div>
    );
  }
  if (question.type === "emotion") {
    const obj = (
      value && typeof value === "object" && !Array.isArray(value) ? value : {}
    ) as Record<string, unknown>;
    if (question.key === "current_concerns") {
      const states = (obj.emotionalState || {}) as Record<string, string>;
      const treatment = String(obj.mentalHealthTreatment || "");
      return (
        <div className="mt-3 space-y-5">
          <textarea
            rows={5}
            value={String(obj.concerns || "")}
            onChange={(event) =>
              onChange({ ...obj, concerns: event.target.value })
            }
            className="w-full rounded-xl border p-3"
            placeholder="선택사항입니다. 현재 가장 힘들거나 걱정되는 점을 편하게 작성해 주세요."
          />
          <div className="rounded-xl border bg-white p-4">
            <h3 className="font-black">
              현재 다음과 관련하여 어려움을 느끼고 있습니까?
            </h3>
            <div className="mt-3 space-y-3">
              {question.options?.map((item) => (
                <div
                  key={item}
                  className="grid gap-2 border-t pt-3 sm:grid-cols-[1fr_auto]"
                >
                  <p className="font-bold">{item}</p>
                  <div className="flex flex-wrap gap-2">
                    {["없음", "조금 있음", "많이 있음"].map((level) => (
                      <label
                        key={level}
                        className="flex min-h-10 items-center gap-2 rounded-lg border px-3"
                      >
                        <input
                          type="radio"
                          checked={states[item] === level}
                          onChange={() =>
                            onChange({
                              ...obj,
                              emotionalState: { ...states, [item]: level },
                            })
                          }
                        />
                        {level}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border bg-white p-4">
            <h3 className="font-black">
              현재 심리상담·정신건강의학과 진료 또는 관련 약물을 복용 중인
              사항이 있습니까?
            </h3>
            <div className="mt-3 flex gap-3">
              {["없음", "있음"].map((choice) => (
                <label
                  key={choice}
                  className="flex min-h-11 items-center gap-2 rounded-lg border px-4"
                >
                  <input
                    type="radio"
                    checked={treatment === choice}
                    onChange={() =>
                      onChange({
                        ...obj,
                        mentalHealthTreatment: choice,
                        ...(choice === "없음"
                          ? { mentalHealthDetail: "" }
                          : {}),
                      })
                    }
                  />
                  {choice}
                </label>
              ))}
            </div>
            {treatment === "있음" ? (
              <textarea
                rows={3}
                value={String(obj.mentalHealthDetail || "")}
                onChange={(event) =>
                  onChange({ ...obj, mentalHealthDetail: event.target.value })
                }
                className="mt-3 w-full rounded-xl border p-3"
                placeholder="상담에 참고할 수 있는 범위에서 간단히 작성해 주세요."
              />
            ) : null}
            <p className="mt-2 text-xs leading-5 text-slate-500">
              ※ 의학적 진단을 위한 질문이 아니라 상담사가 현재 상황을 이해하기
              위한 참고사항입니다.
            </p>
          </div>
        </div>
      );
    }
    return (
      <div className="mt-3 space-y-3">
        {question.options?.map((item) => (
          <div key={item} className="rounded-xl border bg-white p-3">
            <p className="font-bold">{item}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {["거의 없음", "가끔", "자주", "매우 자주"].map((level) => (
                <label key={level} className="flex min-h-10 items-center gap-2">
                  <input
                    type="radio"
                    disabled={disabled}
                    checked={obj[item] === level}
                    onChange={() => onChange({ ...obj, [item]: level })}
                  />
                  {level}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (question.type === "promises") {
    const arr = Array.isArray(value) ? value : ["", "", ""];
    return (
      <div className="mt-3 space-y-2">
        {Array.from(
          { length: question.key.startsWith("q") ? 5 : 3 },
          (_, i) => (
            <input
              key={i}
              disabled={disabled}
              value={arr[i] || ""}
              onChange={(e) => {
                const next = [...arr];
                next[i] = e.target.value;
                onChange(next);
              }}
              placeholder={`${i + 1}. ${i < 3 ? "필수" : "선택"}`}
              className="min-h-12 w-full rounded-xl border p-3"
            />
          ),
        )}
      </div>
    );
  }
  return (
    <textarea
      rows={6}
      disabled={disabled}
      value={String(value || "")}
      onChange={(e) => onChange(e.target.value)}
      className="mt-3 w-full rounded-xl border p-3"
    />
  );
}
function CounselingPageContent() {
  const searchParams = useSearchParams();
  const requestedOrderId = searchParams.get("orderId") || "";
  const fromPayment = searchParams.get("fromPayment") === "1";
  const [data, setData] = useState<Payload | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [submitting, setSubmitting] = useState(false),
    [mode, setMode] = useState<"" | "written" | "phone">(""),
    [privacyConsent, setPrivacyConsent] = useState(false),
    [sensitiveConsent, setSensitiveConsent] = useState(false),
    [step, setStep] = useState(1),
    [answers, setAnswers] = useState<Record<string, Answer>>({}),
    [saveState, setSaveState] = useState(""),
    [reviewingAnswers, setReviewingAnswers] = useState(false),
    [submitModalOpen, setSubmitModalOpen] = useState(false),
    [confirmations, setConfirmations] = useState([false, false]),
    [invalidQuestionKey, setInvalidQuestionKey] = useState("");
  const [address, setAddress] = useState({ province: "", city: "" });
  const [phone, setPhone] = useState({
    phone: "",
    preferredDate: "",
    preferredTime: "",
    availablePeriods: [] as string[],
    phoneMessage: "",
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const storedQuestionVersion = data?.answers?.find(
    (answer) => answer.question_version,
  )?.question_version;
  const isLegacy = storedQuestionVersion === LEGACY_COUNSELING_QUESTION_VERSION;
  const activeQuestions = isLegacy
    ? legacyCounselingQuestions
    : counselingQuestions;
  const activeSteps = isLegacy ? legacyCounselingSteps : counselingSteps;
  const questionVersion = isLegacy
    ? LEGACY_COUNSELING_QUESTION_VERSION
    : COUNSELING_QUESTION_VERSION;
  const totalSteps = activeSteps.length;
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = (await api(
        "/api/counseling/me" +
          (requestedOrderId
            ? `?orderId=${encodeURIComponent(requestedOrderId)}`
            : ""),
      )) as Payload;
      setData(d);
      setAnswers(
        Object.fromEntries(
          (d.answers || []).map((a) => [a.question_key, a.answer_json]),
        ),
      );
      setAddress({
        province: String(d.request?.address_province || ""),
        city: String(d.request?.address_city || ""),
      });
      if (d.request?.counseling_type) setMode(d.request.counseling_type);
    } catch (e) {
      setError(e instanceof Error ? e.message : "조회 실패");
    } finally {
      setLoading(false);
    }
  }, [requestedOrderId]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    setConfirmations(Array(isLegacy ? 4 : 2).fill(false));
  }, [isLegacy]);
  const draft = useCallback(
    async (next = answers) => {
      if (!data?.request?.id || data.request.status !== "written_draft") return;
      setSaveState("저장 중…");
      try {
        const rows = activeQuestions
          .filter((q) => next[q.key] !== undefined)
          .map((q) => ({
            questionKey: q.key,
            questionNumber: q.number,
            questionSnapshot: q.title,
            questionVersion,
            answerJson: next[q.key],
          }));
        await api("/api/counseling/draft", {
          method: "PATCH",
          body: JSON.stringify({
            requestId: data.request.id,
            answers: rows,
            addressProvince: address.province,
            addressCity: address.city,
            caseType: String(
              ((next.case_type || next.q6 || {}) as Record<string, unknown>)
                .choice || (typeof next.q6 === "string" ? next.q6 : ""),
            ),
          }),
        });
        setSaveState("저장 완료");
      } catch {
        setSaveState("저장 실패 — 다시 시도해 주세요.");
      }
    },
    [answers, address, data, activeQuestions, questionVersion],
  );
  const change = (key: string, value: Answer) => {
    const next = { ...answers, [key]: value };
    setAnswers(next);
    if (key === invalidQuestionKey) {
      const question = activeQuestions.find((item) => item.key === key);
      if (question && completeQuestion(question, value)) setInvalidQuestionKey("");
    }
    setSaveState("변경사항 저장 대기");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void draft(next), 900);
  };
  const create = async () => {
    setError("");
    if (!address.province.trim() || !address.city.trim()) {
      setError("주소의 시·도와 시·군·구를 모두 입력해 주세요.");
      return;
    }
    if (
      mode === "phone" &&
      (!phone.phone ||
        !/^(\d{4})-(\d{2})-(\d{2})$/.test(phone.preferredDate) ||
        !phone.preferredTime ||
        !phone.availablePeriods.length)
    ) {
      setError(
        "연락처, 희망 상담일, 희망 상담시간, 연락 가능 시간대를 모두 입력해 주세요.",
      );
      return;
    }
    setSubmitting(true);
    try {
      const body: any = {
        counselingType: mode,
        orderId: requestedOrderId || undefined,
        privacyConsent,
        sensitiveConsent,
        privacyVersion: "2026-09-28",
        sensitiveVersion: "2026-10-08.v1",
        confirmType: true,
        addressProvince: address.province,
        addressCity: address.city,
        ...phone,
      };
      const d = await api("/api/counseling/request", {
        method: "POST",
        body: JSON.stringify(body),
      });
      setData((v) => ({ ...v!, request: d.request }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "신청 실패");
    } finally {
      setSubmitting(false);
    }
  };
  const stepQuestions = useMemo(
    () => activeQuestions.filter((q) => q.step === step),
    [activeQuestions, step],
  );
  useEffect(() => {
    if (!invalidQuestionKey || reviewingAnswers) return;
    const timeout = setTimeout(() => {
      const card = document.getElementById(`counseling-question-${invalidQuestionKey}`);
      if (!card) return;
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      const input = card.querySelector<HTMLElement>(
        'textarea, input:not([type="hidden"]), select, button',
      );
      input?.focus({ preventScroll: true });
    }, 120);
    return () => clearTimeout(timeout);
  }, [invalidQuestionKey, reviewingAnswers, step]);

  const moveToFirstIncomplete = (questions = activeQuestions) => {
    const question = questions.find(
      (item) => !completeQuestion(item, answers[item.key] ?? null),
    );
    if (!question) return false;
    setReviewingAnswers(false);
    setInvalidQuestionKey(question.key);
    setStep(question.step);
    return true;
  };
  const submitted = Boolean(data?.request?.submitted_at);
  if (loading)
    return (
      <main className="mx-auto max-w-4xl p-6">
        상담정보를 안전하게 불러오는 중입니다.
      </main>
    );
  if (error && !data)
    return <main className="mx-auto max-w-4xl p-6 text-red-700">{error}</main>;
  if (!data?.eligible && !data?.request)
    return (
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-3xl font-black">심리상담 요청</h1>
        <p className="mt-5 rounded-xl border p-5">
          현재 유효한 심리상담 종합과정 수강권이 확인되지 않습니다.
        </p>
        <Link href="/dashboard" className="mt-5 inline-block underline">
          마이페이지로 돌아가기
        </Link>
      </main>
    );
  if (!data.request)
    return (
      <main className="mx-auto max-w-5xl p-4 sm:p-8">
        <p className="text-xs font-black tracking-[.12em] text-[#176B68]">RESET COUNSELING</p>
        <h1 className="mt-3 text-[25px] font-black tracking-[-.03em] text-[#102A43] sm:text-3xl">
          {fromPayment ? "결제가 완료되었습니다." : "심리상담 신청이 아직 완료되지 않았습니다."}
        </h1>
        <h2 className="mt-2 text-xl font-black text-[#173968] sm:text-2xl">
          {fromPayment
            ? "이제 심리상담 신청을 진행해 주세요."
            : "서면 또는 유선상담 중 원하는 방식을 선택해 신청해 주세요."}
        </h2>
        <div className="mt-5 rounded-xl border border-[#DCE5EF] bg-[#F5F8FC] p-4">
          <p className="text-sm font-black text-[#102A43]">
            {data.eligibility?.courseName || "구매하신 재범방지교육"}
          </p>
          <p className="mt-1 text-sm font-bold text-[#173968]">심리상담 종합과정</p>
        </div>
        <p className="mt-4 text-sm leading-6 text-[#475569]">
          상담방식을 선택하고 신청을 완료하면 담당 심리상담사가 접수내용을 확인합니다.
        </p>
        <p className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm font-black leading-6 text-blue-950">
          상담과정을 결제하신 회원은 서면 또는 유선 심리상담 중 원하는 방식을
          반드시 신청해 주세요.
        </p>
        <aside className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold leading-6 text-amber-950">
          본인의 의도와 다르게 상담을 요청했거나 잘못 요청하신 경우
          고객센터(010-7727-8619)로 문의해 주세요.
        </aside>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <button
            type="button"
            aria-pressed={mode === "written"}
            onClick={() => {
              setMode("written");
              setError("");
            }}
            className={`rounded-xl border-2 bg-white p-5 text-left transition ${mode === "written" ? "border-[#173968] ring-2 ring-[#173968]/10" : "border-[#E2E8F0]"}`}
          >
            <b className="flex items-center justify-between gap-3 text-[17px]">
              서면상담
              {mode === "written" ? (
                <span className="rounded-full bg-blue-700 px-3 py-1 text-xs !text-white">
                  선택됨
                </span>
              ) : null}
            </b>
            <p className="mt-3 leading-7">
              질문지를 작성·제출하면 상담사가 내용을 검토하고 필요한 경우 추가
              상담을 진행합니다.
            </p>
            <span className="mt-4 flex min-h-12 items-center justify-center rounded-xl bg-[#173968] px-4 text-sm font-black text-white">서면상담 신청하기 →</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === "phone"}
            onClick={() => {
              setMode("phone");
              setError("");
            }}
            className={`rounded-xl border-2 bg-white p-5 text-left transition ${mode === "phone" ? "border-[#173968] ring-2 ring-[#173968]/10" : "border-[#E2E8F0]"}`}
          >
            <b className="flex items-center justify-between gap-3 text-[17px]">
              유선상담
              {mode === "phone" ? (
                <span className="rounded-full bg-blue-700 px-3 py-1 text-xs !text-white">
                  선택됨
                </span>
              ) : null}
            </b>
            <p className="mt-3 leading-7">
              희망 상담시간을 신청하면 담당 상담사와 일정을 조율해 전화 상담을
              진행합니다.
            </p>
            <span className="mt-4 flex min-h-12 items-center justify-center rounded-xl bg-[#173968] px-4 text-sm font-black text-white">유선상담 신청하기 →</span>
          </button>
        </div>
        <section className="mt-6 rounded-2xl border bg-slate-50 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-black">거주 지역</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-800">필수</span>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-600">상세주소는 입력하지 않아도 됩니다. 현재 거주하는 지역을 시·군·구까지만 입력해 주세요.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-bold text-slate-700">
              <span>시·도</span>
              <input
                type="text"
                maxLength={20}
                autoComplete="address-level1"
                value={address.province}
                onChange={(event) => setAddress({ ...address, province: event.target.value })}
                placeholder="예: 경기도"
                className="min-h-12 rounded-xl border bg-white p-3 font-normal"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-bold text-slate-700">
              <span>시·군·구</span>
              <input
                type="text"
                maxLength={20}
                autoComplete="address-level2"
                value={address.city}
                onChange={(event) => setAddress({ ...address, city: event.target.value })}
                placeholder="예: 수원시"
                className="min-h-12 rounded-xl border bg-white p-3 font-normal"
              />
            </label>
          </div>
        </section>
        {mode === "written" ? (
          <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50 p-5 text-blue-950">
            <p className="font-black">서면 심리상담이 선택되었습니다.</p>
            <p className="mt-2 text-sm leading-6">
              아래 동의사항을 확인하고 버튼을 누르면 상담 질문 작성 화면으로
              바로 이동합니다.
            </p>
          </div>
        ) : null}
        {mode === "phone" ? (
          <div className="mt-6 grid gap-3 rounded-2xl bg-slate-50 p-5">
            <input
              className="rounded-xl border p-3"
              placeholder="연락 가능한 전화번호"
              value={phone.phone}
              onChange={(e) => setPhone({ ...phone, phone: e.target.value })}
            />
            <label className="grid gap-1.5 text-sm font-bold text-slate-700">
              <span>희망 상담일</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                autoComplete="off"
                className="rounded-xl border p-3"
                placeholder="예: 20261008"
                value={phone.preferredDate}
                onChange={(e) =>
                  setPhone({
                    ...phone,
                    preferredDate: formatDateInput(e.target.value),
                  })
                }
              />
              <span className="text-xs font-medium text-slate-500">
                숫자 8자리만 입력하면 날짜 형식으로 자동 변환됩니다.
              </span>
            </label>
            <input
              className="rounded-xl border p-3"
              placeholder="희망 상담시간"
              value={phone.preferredTime}
              onChange={(e) =>
                setPhone({ ...phone, preferredTime: e.target.value })
              }
            />
            <div className="flex gap-4">
              {[
                ["morning", "오전"],
                ["afternoon", "오후"],
                ["evening", "저녁"],
              ].map(([v, l]) => (
                <label key={v}>
                  <input
                    type="checkbox"
                    checked={phone.availablePeriods.includes(v)}
                    onChange={() =>
                      setPhone({
                        ...phone,
                        availablePeriods: phone.availablePeriods.includes(v)
                          ? phone.availablePeriods.filter((x) => x !== v)
                          : [...phone.availablePeriods, v],
                      })
                    }
                  />{" "}
                  {l}
                </label>
              ))}
            </div>
            <textarea
              className="rounded-xl border p-3"
              rows={5}
              placeholder="상담 전에 전달하고 싶은 내용 (선택)"
              value={phone.phoneMessage}
              onChange={(e) =>
                setPhone({ ...phone, phoneMessage: e.target.value })
              }
            />
            <p className="text-sm">
              접수내용을 확인한 후 담당 상담사가 연락드립니다. 희망하신 시간은
              상담 일정 조율을 위한 참고사항이며, 실제 연락시간은 조정될 수
              있습니다.
            </p>
          </div>
        ) : null}
        <label className="mt-6 flex gap-3 rounded-xl border p-4">
          <input
            type="checkbox"
            checked={privacyConsent}
            onChange={(e) => setPrivacyConsent(e.target.checked)}
          />
          <span>상담 제공을 위한 일반 개인정보 수집·이용에 동의합니다.</span>
        </label>
        <label className="mt-3 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <input
            type="checkbox"
            checked={sensitiveConsent}
            onChange={(e) => setSensitiveConsent(e.target.checked)}
          />
          <span>
            건강·정신건강·진료·약물·범죄사건 및 경우에 따라 성생활 관련 내용 등
            민감정보 처리에 별도로 동의합니다. 운영자는 정책의
            수집항목·목적·보유기간을 최종 검토해야 합니다.
          </span>
        </label>
        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 font-bold text-red-800"
          >
            {error}
          </p>
        ) : null}
        <button
          disabled={submitting || !mode || !privacyConsent || !sensitiveConsent}
          onClick={() => void create()}
          className="mt-5 min-h-12 rounded-xl bg-[#173968] px-6 font-bold text-white disabled:opacity-40"
        >
          {submitting
            ? "제출 중…"
            : mode === "phone"
              ? "유선상담 요청 제출"
              : "서면상담 질문 작성 시작"}
        </button>
        <Link
          href={`/course-room/?courseId=${encodeURIComponent(data.eligibility?.courseId || "")}`}
          className="mt-4 inline-flex min-h-11 items-center text-sm font-black text-[#173968] underline underline-offset-4"
        >
          나중에 신청하고 강의실로 이동 →
        </Link>
      </main>
    );
  if (data.request.counseling_type === "written" && submitted)
    return (
      <main className="mx-auto max-w-[760px] bg-[#F7F9FC] p-4 sm:p-8">
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-[#475569] sm:p-9">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#B9D8D5] bg-[#EEF8F7] text-2xl font-black text-[#176B68]" aria-hidden="true">✓</div>
          <h1 className="mt-5 break-keep text-[22px] font-black leading-[1.4] text-[#102A43] sm:text-2xl">
            서면상담 질문지 제출이 완료되었습니다.
          </h1>
          <p className="mt-3 text-sm leading-[1.7] sm:text-[15px]">
            제출하신 답변은 담당 심리상담사가 검토할 예정입니다.
          </p>

          <section className="mt-7 border-t border-[#E2E8F0] pt-6 text-sm leading-[1.7] sm:text-[15px]">
            <p>
              검토 과정에서 추가적인 확인이나 상담이 필요한 경우, <strong className="font-extrabold text-[#102A43]">회원가입 시 등록하신 이메일 또는 연락처를 통해 개별 안내</strong>드릴 수 있습니다.
            </p>
          </section>

          <section className="mt-6 rounded-xl border border-[#DCE5EF] bg-[#EEF4FB] p-[18px] sm:p-5">
            <p className="text-sm font-bold text-[#173968]">상담문서 발송 안내</p>
            <p className="mt-3 text-lg font-black text-[#173968] sm:text-[22px]">영업일 기준 1~2일 이내</p>
            <p className="mt-1 text-[15px] font-bold text-[#102A43]">심리상담의견서·기관탄원서 이메일 발송</p>
            <p className="mt-3 text-[13px] font-semibold leading-[1.6] text-[#475569]">제출내용에 대한 상담사 검토 후 추가 상담 없이 문서 작성이 가능한 경우</p>
            <p className="mt-3 text-sm leading-[1.7] text-[#475569]">
              제출하신 내용만으로 상담의견서 작성이 가능하다고 판단되는 경우에는 별도의 추가 상담 없이 <strong className="font-extrabold text-[#173968]">영업일 기준 1~2일 이내에 심리상담의견서와 기관탄원서를 회원가입 시 등록하신 이메일로 발송</strong>해 드립니다.
            </p>
            {data.memberEmail ? (
              <div className="mt-4 rounded-lg border border-[#DCE5EF] bg-white px-4 py-3">
                <p className="text-xs font-bold text-[#64748B]">발송 예정 이메일</p>
                <p className="mt-1 break-all text-sm font-extrabold text-[#173968]">{data.memberEmail}</p>
              </div>
            ) : (
              <p className="mt-4 text-[13px] font-semibold text-[#475569]">등록 이메일이 확인되지 않는 경우 고객센터로 연락해 주세요.</p>
            )}
            <p className="mt-4 text-xs leading-[1.6] text-[#64748B]">*정확한 상담의견서 작성을 위해 추가 확인이 필요한 경우 발송 일정이 달라질 수 있습니다.</p>
          </section>

          <section className="mt-7 border-t border-[#E2E8F0] pt-7">
            <h2 className="text-lg font-extrabold text-[#102A43]">상담문서 수령 후 문의 안내</h2>
            <p className="mt-3 text-sm leading-[1.7]">
              심리상담의견서와 기관탄원서를 수령하신 후 <strong className="font-extrabold text-[#102A43]">내용에 대한 수정 요청이나 궁금한 사항이 있으시면</strong> 아래 고객센터로 연락해 주시기 바랍니다.
            </p>
            <div className="mt-4 grid gap-2 text-sm font-bold text-[#173968] sm:text-[15px]">
              <a className="w-fit max-w-full break-all underline underline-offset-4" href="tel:01077278619">고객센터 전화: 010-7727-8619</a>
              <a className="w-fit max-w-full break-all underline underline-offset-4" href={siteInfo.supportEmailHref}>이메일: {siteInfo.supportEmail}</a>
            </div>
            <p className="mt-4 text-sm leading-[1.7]">접수하신 문의사항은 내용을 확인한 후 안내해 드리겠습니다.</p>
          </section>

          <Link href="/dashboard#counseling-status" className="mt-8 flex min-h-[50px] w-full items-center justify-center rounded-[10px] bg-[#173968] px-5 text-center text-[15px] font-bold text-white">
            심리상담 진행현황 확인하기 →
          </Link>
        </section>

        {(data.followups || []).map((f) => (
          <section key={f.id} className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 text-[#475569]">
            <h2 className="font-black text-[#102A43]">상담사 추가 확인사항</h2>
            <p className="mt-3 whitespace-pre-wrap">{f.question}</p>
            {f.status === "asked" ? (
              <form className="mt-3" onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                await api("/api/counseling/followup", { method: "POST", body: JSON.stringify({ requestId: data.request?.id, followupId: f.id, answer: form.get("answer") }) });
                await load();
              }}>
                <textarea name="answer" required rows={5} className="w-full rounded-xl border p-3" />
                <button className="mt-2 rounded-xl bg-[#173968] px-5 py-3 font-bold text-white">답변 제출</button>
              </form>
            ) : <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-4">{f.answer}</p>}
          </section>
        ))}
      </main>
    );
  if (data.request.counseling_type === "phone")
    return (
      <main className="mx-auto max-w-4xl p-4 sm:p-8">
        <h1 className="text-3xl font-black">심리상담</h1>
        <aside className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold leading-6 text-amber-950">
          본인의 의도와 다르게 상담을 요청했거나 잘못 요청하신 경우
          고객센터(010-7727-8619)로 문의해 주세요.
        </aside>
        <div className="mt-5 rounded-2xl border p-6">
          <p className="text-xl font-bold">
            {statusLabels[data.request.status] || data.request.status}
          </p>
          {data.request.status === "completed" ? (
            <p className="mt-3">
              심리상담이 완료되었습니다. 상담내용을 토대로 관련 서류를 준비하고
              있습니다.
            </p>
          ) : null}
          {data.request.status === "documents_preparing" ? (
            <p className="mt-3">
              상담내용을 토대로 심리상담 관련 서류를 준비하고 있습니다.
            </p>
          ) : null}
          {data.request.status === "documents_emailed" ? (
            <p className="mt-3">
              심리상담 관련 서류가 회원가입 시 등록하신 이메일로 발송되었습니다.
              메일함을 확인해 주세요.
            </p>
          ) : null}
        </div>
        {(data.followups || []).map((f) => (
          <section key={f.id} className="mt-4 rounded-2xl border p-5">
            <h2 className="font-black">상담사 추가 확인사항</h2>
            <p className="mt-3 whitespace-pre-wrap">{f.question}</p>
            {f.status === "asked" ? (
              <form
                className="mt-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  await api("/api/counseling/followup", {
                    method: "POST",
                    body: JSON.stringify({
                      requestId: data.request?.id,
                      followupId: f.id,
                      answer: form.get("answer"),
                    }),
                  });
                  await load();
                }}
              >
                <textarea
                  name="answer"
                  required
                  rows={5}
                  className="w-full rounded-xl border p-3"
                />
                <button className="mt-2 rounded-xl bg-[#173968] px-5 py-3 font-bold text-white">
                  답변 제출
                </button>
              </form>
            ) : (
              <p className="mt-3 rounded-xl bg-slate-50 p-4 whitespace-pre-wrap">
                {f.answer}
              </p>
            )}
          </section>
        ))}
        <Link href="/dashboard" className="mt-6 inline-block underline">
          마이페이지로 돌아가기
        </Link>
      </main>
    );
  const confirmationTexts = isLegacy
    ? [
        "저는 위 내용을 제가 알고 있는 사실과 현재의 생각을 바탕으로 직접 작성하였습니다.",
        "상담의 정확성을 위해 사실과 다른 내용을 의도적으로 작성하지 않았습니다.",
        "작성내용이 충분하지 않거나 추가적인 상담이 필요한 경우 심리상담사가 추가 서면질의 또는 유선상담을 요청할 수 있다는 점을 확인하였습니다.",
        "심리상담의견서는 담당 심리상담사가 상담내용을 검토한 후 전문적 상담의견을 작성하는 문서임을 확인하였습니다.",
      ]
    : [
        "위 내용은 제가 알고 있는 사실과 현재의 생각을 바탕으로 작성하였습니다.",
        "담당 심리상담사가 의견서 작성에 추가 확인이 필요하다고 판단하는 경우 추가 서면질문 또는 유선상담이 진행될 수 있음을 확인하였습니다.",
      ];
  const submitWritten = async () => {
    if (!address.province.trim() || !address.city.trim()) {
      setError("주소의 시·도와 시·군·구를 모두 입력해 주세요.");
      setReviewingAnswers(false);
      setStep(1);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await draft();
      await api("/api/counseling/submit", {
        method: "POST",
        body: JSON.stringify({
          requestId: data.request?.id,
          confirmations,
          questionVersion,
        }),
      });
      setSubmitModalOpen(false);
      await load();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "최종 제출에 실패했습니다.",
      );
      setSubmitModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };
  if (reviewingAnswers)
    return (
      <main className="mx-auto max-w-4xl p-4 sm:p-8">
        <header>
          <p className="font-bold text-blue-800">비대면 서면 심리상담</p>
          <h1 className="mt-2 text-3xl font-black">작성내용 확인</h1>
          <p className="mt-2 text-slate-600">
            제출 전 전체 답변을 확인하고 필요한 단계는 수정할 수 있습니다.
          </p>
        </header>
        <div className="mt-6 space-y-5">
          <section className="rounded-2xl border bg-slate-50 p-5">
            <h2 className="text-lg font-black">주소</h2>
            <p className="mt-2 text-sm text-slate-700">
              {address.province} {address.city}
            </p>
          </section>
          {activeSteps.map((title, index) => (
            <section key={title} className="rounded-2xl border bg-slate-50 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-black">
                  {index + 1}. {title}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setStep(index + 1);
                    setReviewingAnswers(false);
                  }}
                  className="rounded-lg border bg-white px-3 py-2 text-sm font-bold"
                >
                  수정
                </button>
              </div>
              <div className="mt-4 space-y-4">
                {activeQuestions
                  .filter((question) => question.step === index + 1)
                  .map((question) => (
                    <article key={question.key} className="border-t pt-3">
                      <h3 className="text-sm font-black">
                        {question.number}. {question.title}
                      </h3>
                      <AnswerSummary value={answers[question.key] ?? null} />
                    </article>
                  ))}
              </div>
            </section>
          ))}
        </div>
        <section className="mt-6 rounded-2xl border p-5">
          <h2 className="text-xl font-black">최종 확인</h2>
          {confirmationTexts.map((text, index) => (
            <label
              key={text}
              className="mt-3 flex min-h-12 gap-3 rounded-xl border p-3"
            >
              <input
                type="checkbox"
                checked={confirmations[index] || false}
                onChange={(event) =>
                  setConfirmations(
                    confirmations.map((checked, current) =>
                      current === index ? event.target.checked : checked,
                    ),
                  )
                }
              />
              <span>{text}</span>
            </label>
          ))}
          {error ? (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-50 p-4 font-bold text-red-800"
            >
              {error}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setReviewingAnswers(false)}
              className="rounded-xl border px-5 py-3 font-bold"
            >
              작성 화면으로 돌아가기
            </button>
            <button
              type="button"
              disabled={!confirmations.every(Boolean) || submitting}
              onClick={() => setSubmitModalOpen(true)}
              className="rounded-xl bg-red-700 px-5 py-3 font-bold text-white disabled:opacity-40"
            >
              서면상담 제출
            </button>
          </div>
        </section>
        {submitModalOpen ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-title"
          >
            <section className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
              <h2 id="submit-title" className="text-xl font-black">
                서면상담 내용을 제출하시겠습니까?
              </h2>
              <p className="mt-4 whitespace-pre-line leading-7 text-slate-700">
                {
                  "제출 후에는 담당 상담사가 상담내용을 검토하므로\n기존 작성내용을 직접 수정할 수 없습니다.\n\n추가 확인이 필요한 경우 담당 상담사가\n서면질문 또는 유선상담을 요청할 수 있습니다."
                }
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSubmitModalOpen(false)}
                  className="rounded-xl border px-5 py-3 font-bold"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submitWritten()}
                  className="rounded-xl bg-red-700 px-5 py-3 font-bold text-white disabled:opacity-50"
                >
                  {submitting ? "제출 중…" : "제출하기"}
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </main>
    );
  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-8">
      <header>
        <p className="font-bold text-blue-800">비대면 서면 심리상담</p>
        <h1 className="mt-2 text-3xl font-black">
          {step} / {totalSteps} 단계 · {activeSteps[step - 1]}
        </h1>
        <div className="mt-4 h-2 rounded bg-slate-200">
          <div
            className="h-2 rounded bg-blue-700 transition-[width]"
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>
        <p className="mt-3 text-sm font-bold">{saveState}</p>
      </header>
      {step === 1 ? (
        <>
        <aside className="mt-6 rounded-2xl bg-blue-50 p-5 leading-7">
          <h2 className="font-black">비대면 서면 심리상담</h2>
          <p className="mt-2 whitespace-pre-line">
            {isLegacy
              ? "기존에 작성 중인 상담지는 기존 문항과 저장 버전을 유지하여 이어서 작성할 수 있습니다."
              : "본 서면상담은 전화로 자신의 상황을 설명하는 것이 부담스럽거나, 생각을 충분히 정리하여 글로 상담받기를 원하는 분을 위한 비대면 심리상담 방식입니다.\n\n작성하신 내용은 담당 심리상담사가 직접 검토하며, 현재의 심리상태, 사건에 대한 인식, 사건 발생에 영향을 미친 요인, 재발 위험요인 및 재발방지를 위한 변화와 실천계획 등을 종합적으로 살펴봅니다.\n\n작성 내용만으로 충분한 상담이 어렵거나 추가 확인이 필요한 경우, 담당 상담사가 추가 서면질문 또는 유선상담을 요청할 수 있습니다.\n\n본 상담지는 정답을 평가하기 위한 시험이 아닙니다. 자신에게 유리하게 작성하기보다는 현재의 생각과 상황을 가능한 구체적이고 사실대로 작성해 주시기 바랍니다.\n\n※ 서면상담은 단순 서류작성 서비스가 아니며, 상담내용의 충분성에 따라 추가 확인 절차가 진행될 수 있습니다."}
          </p>
        </aside>
        <section className="mt-5 rounded-2xl border bg-slate-50 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-black">거주 지역 확인</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-800">필수</span>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-600">신청할 때 입력한 지역입니다. 변경되었거나 비어 있다면 시·군·구까지만 입력해 주세요.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-bold text-slate-700">
              <span>시·도</span>
              <input
                type="text"
                maxLength={20}
                autoComplete="address-level1"
                value={address.province}
                onChange={(event) => setAddress({ ...address, province: event.target.value })}
                placeholder="예: 경기도"
                className="min-h-12 rounded-xl border bg-white p-3 font-normal"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-bold text-slate-700">
              <span>시·군·구</span>
              <input
                type="text"
                maxLength={20}
                autoComplete="address-level2"
                value={address.city}
                onChange={(event) => setAddress({ ...address, city: event.target.value })}
                placeholder="예: 수원시"
                className="min-h-12 rounded-xl border bg-white p-3 font-normal"
              />
            </label>
          </div>
        </section>
        </>
      ) : null}
      <div className="mt-6 space-y-5">
        {invalidQuestionKey ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-[13px] font-semibold text-[#B91C1C]">
            작성하지 않은 필수 질문이 있습니다. 해당 질문을 작성해 주세요.
          </p>
        ) : null}
        {stepQuestions.map((question) => (
          <section
            key={question.key}
            id={`counseling-question-${question.key}`}
            className={`scroll-mt-28 rounded-2xl border p-4 transition-colors sm:p-5 ${invalidQuestionKey === question.key ? "border-[#DC2626] bg-[#FFF7F7]" : "bg-slate-50"}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-black">
                {question.number}. {question.title}
              </h2>
              <span
                className={
                  question.required
                    ? "rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-800"
                    : "rounded-full bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600"
                }
              >
                {question.required ? "필수" : "선택"}
              </span>
            </div>
            {question.key === "change_details" &&
            (
              (answers.change_actions || {}) as { choices?: string[] }
            ).choices?.includes("아직 특별히 실천한 것은 없음") ? (
              <p className="mt-2 text-sm leading-6 text-slate-600">
                아직 실제로 실천한 내용이 없다면 앞으로 가장 먼저 변화시키고
                싶은 부분을 작성해 주세요.
              </p>
            ) : question.help ? (
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {question.help}
              </p>
            ) : null}
            <QuestionInput
              question={question}
              value={answers[question.key] ?? null}
              onChange={(value) => change(question.key, value)}
              disabled={false}
            />
            {invalidQuestionKey === question.key ? (
              <p className="mt-2 text-[13px] font-semibold text-[#B91C1C]">
                이 질문을 작성해 주세요.
              </p>
            ) : null}
          </section>
        ))}
      </div>
      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 p-4 font-bold text-red-800"
        >
          {error}
        </p>
      ) : null}
      <nav className="mt-6 grid grid-cols-3 gap-2">
        <button
          disabled={step === 1}
          onClick={async () => {
            await draft();
            setStep((current) => Math.max(1, current - 1));
          }}
          className="rounded-xl border px-3 py-3 font-bold disabled:opacity-30"
        >
          이전
        </button>
        <button
          onClick={() => void draft()}
          className="rounded-xl border px-3 py-3 font-bold"
        >
          임시저장
        </button>
        <button
          onClick={async () => {
                if (
                  step === 1 &&
                  (!address.province.trim() || !address.city.trim())
                ) {
                  setError("주소의 시·도와 시·군·구를 모두 입력해 주세요.");
                  return;
                }
                setError("");
            await draft();
            if (step === totalSteps) {
              if (!moveToFirstIncomplete()) {
                setInvalidQuestionKey("");
                setReviewingAnswers(true);
              }
              return;
            }
            if (!moveToFirstIncomplete(stepQuestions)) {
              setInvalidQuestionKey("");
              setStep((current) => Math.min(totalSteps, current + 1));
            }
          }}
          className="rounded-xl bg-[#173968] px-3 py-3 font-bold text-white"
        >
          {step === totalSteps ? "작성내용 확인" : "다음"}
        </button>
      </nav>
    </main>
  );
}

export default function CounselingPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl p-4 sm:p-8">
          <p className="font-bold text-[#173968]">상담 신청 화면을 불러오는 중입니다.</p>
        </main>
      }
    >
      <CounselingPageContent />
    </Suspense>
  );
}
