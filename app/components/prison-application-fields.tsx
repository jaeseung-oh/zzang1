"use client";

import { PRISON_DEFAULT_COURSES, PRISON_DELIVERY_TYPES, PRISON_RECIPIENT_TYPES, PRISON_RELATIONS } from "@/lib/prison/workflow";
import { useEffect, useState } from "react";
import { prisonApiBase as apiBase } from "@/lib/prison/api";

export type PrisonCourseChoice = { id: string; title: string; basic: boolean; advanced: boolean; active?: boolean };
export type PrisonApplicationFieldsValue = Record<string, string | boolean>;

export function usePrisonCourses(enabled: boolean, initial: PrisonCourseChoice[] = PRISON_DEFAULT_COURSES) {
  const [courses, setCourses] = useState(initial);
  useEffect(() => {
    if (!enabled || !apiBase) return;
    const controller = new AbortController();
    fetch(`${apiBase}/api/prison/courses`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (Array.isArray(data.courses)) setCourses(data.courses);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [enabled]);
  return courses;
}

const groups = [
  { title: "신청자 정보", fields: [
    ["applicantName", "신청자 성명", "text"], ["applicantPhone", "신청자 연락처", "tel"],
    ["applicantEmail", "신청자 이메일", "email"], ["relation", "교육생과의 관계", PRISON_RELATIONS],
  ] },
  { title: "실제 교육생 정보", fields: [
    ["studentName", "교육생 성명", "text"], ["studentBirthDate", "교육생 생년월일", "date"],
    ["facility", "수용시설명", "text"], ["prisonerNumber", "수용번호", "text"],
    ["courtDate", "재판 예정일", "date"], ["dueDate", "자료 제출 희망일", "date"], ["notes", "기타 요청사항", "textarea"],
  ] },
  { title: "교재 수령정보", fields: [
    ["deliveryType", "수령처", PRISON_DELIVERY_TYPES], ["deliveryName", "수령인 성명", "text"],
    ["deliveryAddress", "수령 주소", "text"], ["deliveryPhone", "수령처 연락처", "tel"], ["deliveryNotes", "배송 특이사항", "textarea"],
  ] },
  { title: "최종 발급자료 수령정보", fields: [
    ["recipientType", "자료 수령인", PRISON_RECIPIENT_TYPES], ["recipientEmail", "수령인 이메일", "email"],
    ["recipientPhone", "수령인 연락처", "tel"], ["recipientMethod", "자료 전달방법", ["이메일", "우편", "기타"]],
  ] },
] as const;

export default function PrisonApplicationFields({
  value, onChange, courses, plan, lockCourse = false,
}: {
  value: PrisonApplicationFieldsValue;
  onChange: (data: PrisonApplicationFieldsValue) => void;
  courses: PrisonCourseChoice[];
  plan?: "basic" | "advanced";
  lockCourse?: boolean;
}) {
  const fieldClass = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-950";
  function set(name: string, fieldValue: string | boolean) {
    onChange({ ...value, [name]: fieldValue });
  }
  const applicableCourses = courses.filter((course) => !plan || course[plan] || (lockCourse && course.id === value.studyCourseId));
  return (
    <div className="grid gap-5">
      <label className="grid gap-1.5 text-sm font-bold">교육과정
        <select value={String(value.studyCourseId || "")} disabled={lockCourse} onChange={(event) => set("studyCourseId", event.target.value)} className={fieldClass}>
          <option value="">교육과정을 선택해 주세요</option>
          {applicableCourses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select>
      </label>
      {groups.map((group) => (
        <fieldset key={group.title} className="border-t border-slate-200 pt-4">
          <legend className="pr-2 font-bold text-[#173968]">{group.title}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {group.fields.map(([key, label, type]) => {
              const inputValue = String(value[key] || "");
              return (
                <label key={key} className="grid gap-1.5 text-sm font-semibold text-slate-800">
                  {label}
                  {typeof type !== "string" ? (
                    <select className={fieldClass} value={inputValue} onChange={(event) => set(key, event.target.value)}>
                      <option value="">선택</option>
                      {type.map((item) => <option key={item}>{item}</option>)}
                    </select>
                  ) : type === "textarea" ? (
                    <textarea rows={2} className={`${fieldClass} py-2`} value={inputValue} onChange={(event) => set(key, event.target.value)} />
                  ) : (
                    <input type={type} className={fieldClass} value={inputValue} onChange={(event) => set(key, event.target.value)} />
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      <label className="flex items-start gap-2 break-keep rounded-lg bg-[#F5F7FA] p-3 text-sm leading-6">
        <input type="checkbox" className="mt-1 size-4" checked={value.authorized === true} onChange={(event) => set("authorized", event.target.checked)} />
        교육생의 정보를 교육 신청과 교재 발송에 이용하고, 지정된 수령인에게 교육자료와 발급문서를 전달하는 데 필요한 권한을 확인했습니다.
      </label>
    </div>
  );
}
