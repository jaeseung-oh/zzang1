"use client";

import { useState } from "react";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { invalidateEnrollmentLookupCache } from "@/lib/course/enrollment-service";
import { familyRelations } from "@/lib/course/family-education";

type FamilyInfoEnrollment = {
  courseId?: string;
  familyStudentName?: string | null;
  familyStudentBirthDate?: string | null;
  educationTargetName?: string | null;
  familyRelation?: string | null;
  progress?: number;
  certificateIssued?: boolean;
};

function formatBirthInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

export default function FamilyInfoEditor({ enrollment, memberName = "" }: { enrollment: FamilyInfoEnrollment; memberName?: string }) {
  const savedRelation = String(enrollment.familyRelation || "");
  const relationIsPreset = (familyRelations as readonly string[]).includes(savedRelation);
  const [editing, setEditing] = useState(!enrollment.familyStudentName || !enrollment.familyStudentBirthDate || !enrollment.educationTargetName || !savedRelation);
  const [name, setName] = useState(String(enrollment.familyStudentName || ""));
  const [birthDate, setBirthDate] = useState(String(enrollment.familyStudentBirthDate || ""));
  const [targetName, setTargetName] = useState(String(enrollment.educationTargetName || memberName || ""));
  const [relation, setRelation] = useState(relationIsPreset ? savedRelation : savedRelation ? "기타" : "");
  const [otherRelation, setOtherRelation] = useState(relationIsPreset ? "" : savedRelation);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const locked = Boolean(enrollment.certificateIssued || Number(enrollment.progress || 0) >= 100);

  const finalRelation = relation === "기타" ? otherRelation.trim() : relation;
  const save = async () => {
    try {
      setSaving(true);
      setMessage("");
      const user = await requireAuthenticatedUser();
      const apiBaseUrl = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL?.replace(/\/$/, "");
      if (!apiBaseUrl) throw new Error("가족정보 저장 API 설정이 없습니다.");
      const response = await fetch(apiBaseUrl + "/api/family-info", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + await user.getIdToken() },
        body: JSON.stringify({ courseId: enrollment.courseId, familyStudentName: name.trim(), familyStudentBirthDate: birthDate, educationTargetName: targetName.trim(), familyRelation: finalRelation }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || "가족정보를 저장하지 못했습니다.");
      invalidateEnrollmentLookupCache(user.uid);
      setMessage("가족교육 수료증 발급정보를 저장했습니다.");
      setEditing(false);
      window.setTimeout(() => window.location.reload(), 500);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "가족정보를 저장하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  };

  if (!editing) return <div className="mt-4 rounded-xl border border-[#B7C9E5] bg-[#EEF4FB] p-4 text-sm leading-6"><p className="font-black text-[#173968]">수료증 발급정보</p><p className="mt-2">수강자(가족명): <b>{name}</b> · 생년월일: <b>{birthDate}</b></p><p>교육대상자: <b>{targetName}</b> · 관계: <b>{finalRelation}</b></p>{!locked?<button type="button" onClick={()=>setEditing(true)} className="mt-3 rounded-lg border border-[#173968] bg-white px-3 py-2 text-xs font-black text-[#173968]">수정</button>:<p className="mt-2 text-xs font-bold text-slate-600">수료 후에는 관리자 확인을 통해서만 정정할 수 있습니다.</p>}{message?<p className="mt-2 font-bold text-emerald-700">{message}</p>:null}</div>;

  return <div className="mt-4 rounded-xl border-2 border-[#B7C9E5] bg-[#F8FAFC] p-4"><p className="font-black text-[#173968]">수료증 발급정보를 확인해주세요</p><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold">수강자(가족명)<input value={name} onChange={e=>setName(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"/></label><label className="text-xs font-bold">생년월일<input value={birthDate} inputMode="numeric" maxLength={10} onChange={e=>setBirthDate(formatBirthInput(e.target.value))} placeholder="19900101" className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"/></label><label className="text-xs font-bold">교육대상자<input value={targetName} onChange={e=>setTargetName(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"/></label><label className="text-xs font-bold">관계<select value={relation} onChange={e=>setRelation(e.target.value)} className="mt-1 h-10 w-full rounded-lg border bg-white px-3 text-sm"><option value="">선택</option>{familyRelations.map(item=><option key={item} value={item}>{item}</option>)}</select></label>{relation==="기타"?<label className="text-xs font-bold sm:col-span-2">관계 직접입력<input value={otherRelation} onChange={e=>setOtherRelation(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"/></label>:null}</div><div className="mt-3 flex gap-2"><button type="button" disabled={saving} onClick={save} className="min-h-10 rounded-lg bg-[#173968] px-4 text-sm font-black text-white disabled:opacity-50">{saving?"저장 중":"확인·저장"}</button>{enrollment.familyStudentName?<button type="button" onClick={()=>setEditing(false)} className="min-h-10 rounded-lg border bg-white px-4 text-sm font-black">취소</button>:null}</div>{message?<p className="mt-2 text-sm font-bold text-rose-700">{message}</p>:null}</div>;
}
