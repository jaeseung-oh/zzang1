import { doc, getDoc, increment, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebaseServices } from "@/lib/firebase/client";
import { getUserBirthDate, getUserDisplayName } from "@/lib/user-identity";

export type CertificateIdentity = {
  realName?: string;
  dateOfBirth?: string;
  lockedAt?: unknown;
  lockSource?: string | null;
  purchaseId?: string | null;
};

export type StoredUserProfile = {
  uid?: string;
  userId?: string;
  loginId?: string | null;
  fullName: string;
  realName?: string;
  dateOfBirth?: string;
  birthDate?: string;
  email: string | null;
  isEmailVerified?: boolean;
  emailVerifiedAt?: unknown;
  verificationEmailLastSentAt?: unknown;
  verificationEmailSendCount?: number;
  verificationEmailLastError?: string | null;
  phoneNumber: string | null;
  phone?: string | null;
  provider: string;
  providerLabel: string;
  nickname: string | null;
  termsAccepted?: boolean;
  privacyAccepted?: boolean;
  sensitiveInfoAccepted?: boolean;
  termsAgreedAt?: unknown;
  termsVersion?: string;
  privacyAgreedAt?: unknown;
  privacyVersion?: string;
  certificateIdentity?: CertificateIdentity;
  createdAt?: unknown;
  joinedAt?: unknown;
  crmJoinedAt?: unknown;
  updatedAt?: unknown;
  documentEligibilityPolicy?: string;
};

export type UpsertUserProfileInput = {
  uid: string;
  fullName: string;
  realName?: string | null;
  dateOfBirth?: string | null;
  email?: string | null;
  isEmailVerified?: boolean;
  phoneNumber?: string | null;
  provider?: string | null;
  providerLabel?: string | null;
  nickname?: string | null;
  termsAccepted?: boolean;
  privacyAccepted?: boolean;
  sensitiveInfoAccepted?: boolean;
  termsVersion?: string;
  privacyVersion?: string;
};

export type EnsureCertificateIdentityLockInput = {
  uid: string;
  purchaseId?: string | null;
  lockSource?: "payment" | "completion" | "admin";
};

function normalizePhoneNumber(value?: string | null) {
  const raw = String(value || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("010")) return digits.slice(0, 3) + "-" + digits.slice(3, 7) + "-" + digits.slice(7);
  if (digits.length === 10 && digits.startsWith("02")) return digits.slice(0, 2) + "-" + digits.slice(2, 6) + "-" + digits.slice(6);
  if (digits.length === 10) return digits.slice(0, 3) + "-" + digits.slice(3, 6) + "-" + digits.slice(6);
  return raw || null;
}

function normalizeDateOfBirth(value?: string | null) {
  const raw = String(value || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (/^\d{8}$/.test(digits)) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
  }
  return raw;
}

function assertValidDateOfBirth(value?: string | null) {
  if (!value) {
    throw new Error("생년월일을 입력해 주세요.");
  }

  const matched = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!matched) {
    throw new Error("생년월일은 YYYY-MM-DD 형식이어야 합니다.");
  }

  const [, yearText, monthText, dayText] = matched;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const candidate = new Date(year, month - 1, day);

  const isSameCalendarDate =
    !Number.isNaN(candidate.getTime()) &&
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day;

  if (!isSameCalendarDate) {
    throw new Error("유효한 생년월일을 입력해 주세요.");
  }

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  if (candidate > todayStart) {
    throw new Error("유효한 생년월일을 입력해 주세요.");
  }
}

export function getCertificateIdentity(profile: StoredUserProfile | null) {
  const lockedName = profile?.certificateIdentity?.realName?.trim();
  const lockedDateOfBirth = profile?.certificateIdentity?.dateOfBirth?.trim();

  if (lockedName && lockedDateOfBirth) {
    return {
      realName: lockedName,
      dateOfBirth: lockedDateOfBirth,
      lockedAt: profile?.certificateIdentity?.lockedAt,
      lockSource: profile?.certificateIdentity?.lockSource ?? null,
      purchaseId: profile?.certificateIdentity?.purchaseId ?? null,
      isLocked: true,
    } as const;
  }

  return {
    realName: getUserDisplayName(profile),
    dateOfBirth: getUserBirthDate(profile),
    lockedAt: null,
    lockSource: null,
    purchaseId: null,
    isLocked: false,
  } as const;
}

export async function getUserProfile(uid: string) {
  const { db } = getFirebaseServices();
  const snapshot = await getDoc(doc(db, "users", uid));

  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data() as StoredUserProfile;
}

export async function ensureCertificateIdentityLock(input: EnsureCertificateIdentityLockInput) {
  const { db } = getFirebaseServices();
  const userRef = doc(db, "users", input.uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    throw new Error("회원 정보를 먼저 저장해 주세요.");
  }

  const profile = snapshot.data() as StoredUserProfile;
  const currentIdentity = getCertificateIdentity(profile);

  if (currentIdentity.isLocked) {
    return currentIdentity;
  }

  const realName = currentIdentity.realName.trim();
  const dateOfBirth = currentIdentity.dateOfBirth.trim();

  if (!realName) {
    throw new Error("수료증 발급 기준 잠금을 위해 실명을 먼저 저장해 주세요.");
  }

  assertValidDateOfBirth(dateOfBirth);

  await setDoc(
    userRef,
    {
      certificateIdentity: {
        realName,
        dateOfBirth,
        lockedAt: serverTimestamp(),
        lockSource: input.lockSource ?? "payment",
        purchaseId: input.purchaseId ?? null,
      },
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return {
    realName,
    dateOfBirth,
    lockedAt: new Date().toISOString(),
    lockSource: input.lockSource ?? "payment",
    purchaseId: input.purchaseId ?? null,
    isLocked: true,
  } as const;
}

export async function upsertUserProfile(input: UpsertUserProfileInput) {
  const realName = (input.realName ?? input.fullName).trim();
  if (!realName) {
    throw new Error("실명을 입력해 주세요.");
  }

  const normalizedDateOfBirth = normalizeDateOfBirth(input.dateOfBirth);
  const normalizedPhoneNumber = normalizePhoneNumber(input.phoneNumber);
  assertValidDateOfBirth(normalizedDateOfBirth);

  const { db } = getFirebaseServices();
  const userRef = doc(db, "users", input.uid);
  const existingSnapshot = await getDoc(userRef);
  const normalizedEmail = input.email?.trim().toLowerCase() || null;
  const payload: Record<string, unknown> = {
    uid: input.uid,
    userId: input.uid,
    loginId: normalizedEmail,
    fullName: realName,
    realName,
    dateOfBirth: normalizedDateOfBirth,
    birthDate: normalizedDateOfBirth,
    email: normalizedEmail,
    phoneNumber: normalizedPhoneNumber,
    phone: normalizedPhoneNumber,
    provider: input.provider ?? "password",
    providerLabel: input.providerLabel ?? "이메일 회원",
    nickname: input.nickname ?? null,
    termsAccepted: input.termsAccepted ?? false,
    privacyAccepted: input.privacyAccepted ?? false,
    sensitiveInfoAccepted: input.sensitiveInfoAccepted ?? false,
    updatedAt: serverTimestamp(),
  };

  // A profile edit sends no consent fields and, for Naver members, no email: keep what is stored
  // instead of clearing the member's recorded consent or address.
  if (existingSnapshot.exists()) {
    const existing = existingSnapshot.data() as Record<string, unknown>;
    // A stored name is changed only by an administrator; firestore.rules refuses it from a member.
    if (getUserDisplayName(existing as StoredUserProfile)) {
      delete payload.fullName;
      delete payload.realName;
      if (!String(existing.fullName || "").trim()) payload.fullName = getUserDisplayName(existing as StoredUserProfile);
    }
    for (const field of ["termsAccepted", "privacyAccepted", "sensitiveInfoAccepted"] as const) {
      if (input[field] === undefined) payload[field] = existing[field] === true;
    }
    if (!normalizedEmail && typeof existing.email === "string" && existing.email) {
      payload.email = existing.email;
      payload.loginId = existing.loginId ?? existing.email;
    }
  }

  if (input.termsAccepted && input.termsVersion) {
    payload.termsAgreedAt = serverTimestamp();
    payload.termsVersion = input.termsVersion;
  }
  if (input.privacyAccepted && input.privacyVersion) {
    payload.privacyAgreedAt = serverTimestamp();
    payload.privacyVersion = input.privacyVersion;
  }

  if (input.isEmailVerified === true) {
    payload.isEmailVerified = true;
    payload.emailVerifiedAt = serverTimestamp();
  } else if (input.isEmailVerified === false) {
    payload.isEmailVerified = false;
  }

  if (!existingSnapshot.exists()) {
    payload.documentEligibilityPolicy = "progress-60-v1";
    payload.createdAt = serverTimestamp();
    payload.joinedAt = serverTimestamp();
    payload.crmJoinedAt = serverTimestamp();
    payload.lastLoginAt = serverTimestamp();
  }

  await setDoc(userRef, payload, { merge: true });
}

/**
 * Birth date correction by the member, or the missing name and birth date asked before payment.
 * Touches only those fields. A stored name is never changed here (only an administrator changes it).
 */
export async function saveMemberIdentity(input: { uid: string; birthDate: string; name?: string; email?: string | null; provider?: string }) {
  assertValidDateOfBirth(input.birthDate);
  const { db } = getFirebaseServices();
  const userRef = doc(db, "users", input.uid);
  const snapshot = await getDoc(userRef);
  const profile = snapshot.exists() ? (snapshot.data() as StoredUserProfile) : null;
  const realName = getUserDisplayName(profile) || input.name?.trim() || "";
  if (!realName) throw new Error("실명을 입력해 주세요.");

  if (!profile) {
    await upsertUserProfile({ uid: input.uid, fullName: realName, dateOfBirth: input.birthDate, email: input.email, provider: input.provider });
    return { realName, phoneNumber: null };
  }

  const payload: Record<string, unknown> = { dateOfBirth: input.birthDate, birthDate: input.birthDate, updatedAt: serverTimestamp() };
  if (!profile.fullName?.trim()) Object.assign(payload, { fullName: realName, realName });
  // Older profiles can miss these two; the Firestore rule requires them to be present.
  if (profile.email === undefined) payload.email = input.email ?? null;
  if (profile.phoneNumber === undefined) payload.phoneNumber = null;
  if (profile.certificateIdentity?.dateOfBirth) payload.certificateIdentity = { dateOfBirth: input.birthDate };
  await setDoc(userRef, payload, { merge: true });
  return { realName, phoneNumber: profile.phoneNumber || profile.phone || null };
}

export async function recordUserLoginSummary(uid: string) {
  const { db } = getFirebaseServices();
  const userRef = doc(db, "users", uid);
  const existingSnapshot = await getDoc(userRef);
  if (!existingSnapshot.exists()) {
    return;
  }

  const payload: Record<string, unknown> = {
    uid,
    userId: uid,
    lastLoginAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(userRef, payload, { merge: true });
}

export async function recordVerificationEmailAttempt(uid: string, result: { ok: boolean; errorCode?: string | null; errorMessage?: string | null }) {
  const { db } = getFirebaseServices();
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (result.ok) {
    payload.verificationEmailLastSentAt = serverTimestamp();
    payload.verificationEmailSendCount = increment(1);
    payload.verificationEmailLastError = null;
  } else {
    payload.verificationEmailLastError = [result.errorCode, result.errorMessage].filter(Boolean).join(": ") || "unknown";
  }

  await setDoc(doc(db, "users", uid), payload, { merge: true });
}
