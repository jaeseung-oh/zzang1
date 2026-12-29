"use client";

import { collection, doc, getDocsFromServer, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import Link from "next/link";
import Script from "next/script";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { DUI_CBT_ADVANCED_COURSE_ID, defaultCourse, getCourseDefinition, getMemberCourseModules, isKnownCourseId } from "@/lib/course/catalog";
import { moduleProgressToLessonProgress, saveCourseProgressSnapshot } from "@/lib/course/progress-service";
import { getFirebaseServices } from "@/lib/firebase/client";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { getUserProfile } from "@/lib/firebase/user-profile";
import styles from "@/app/components/flow/flow.module.css";
import { getVerifiedUserEnrollments, isEnrollmentActive, resolveCourseId, type EnrollmentRecord } from "@/lib/course/enrollment-service";
import { isSuperAdmin } from "@/lib/auth/auth-role-service";
import { trackCourseComplete, trackCourseStart } from "@/lib/analytics/ga";

type SaveCourseProgressResponse = {
  progressId: string;
  completionRate: number;
  isCompleted: boolean;
  paymentVerified: boolean;
  certificateEligible: boolean;
  issuedCertificates: Array<{
    certificateId: string;
    documentType: string;
    issueNumber: string;
  }>;
};

type GetCourseVideoAccessResponse = {
  provider?: "storage" | "cloudflare-stream";
  videoUrl: string;
  streamUid?: string;
  expiresAt: number;
  durationHintSeconds: number;
};

type CloudflareStreamPlayer = {
  currentTime: number;
  duration: number;
  paused: boolean;
  ended: boolean;
  play: () => void | Promise<void>;
  addEventListener: (eventName: string, listener: () => void) => void;
  removeEventListener: (eventName: string, listener: () => void) => void;
};

declare global {
  interface Window {
    Stream?: (element: HTMLIFrameElement) => CloudflareStreamPlayer;
  }
}

type CaseType = "dui" | "sexual" | "drug" | "violence" | "other";

type ModuleProgressState = {
  watchedSeconds: number;
  durationSeconds: number;
  completionRate: number;
  lastPlaybackPositionSeconds: number;
  isCompleted: boolean;
};

type StoredPlaybackSnapshot = {
  userId: string;
  caseType: CaseType;
  selectedModuleId: string;
  legalAccepted: boolean;
  legalAcceptedDate?: string;
  reviewAccepted: boolean;
  purchaseNoticeAccepted: boolean;
  moduleProgress: Record<string, ModuleProgressState>;
  savedAt: string;
};

type ProgressRecord = {
  caseType?: CaseType;
  watchedSeconds?: number;
  durationSeconds?: number;
  completionRate?: number;
  remainingSeconds?: number;
  lastPlaybackPositionSeconds?: number;
  lastLessonId?: string;
  lastLessonTime?: number;
  completedModuleCount?: number;
  totalModuleCount?: number;
  moduleProgress?: Record<string, ModuleProgressState>;
  isCompleted?: boolean;
  legalDisclaimerAccepted?: boolean;
  legalNoticeAcceptedAt?: { seconds: number } | string | Date | null;
  legalNoticeAcceptedDate?: string;
  userReviewAccepted?: boolean;
  updatedAt?: { seconds: number };
};

const disclaimer =
  "본 과정은 법률 검토나 상담을 제공하지 않으며, 사용자가 자신의 생활 변화와 재발 방지 계획을 스스로 정리할 수 있도록 돕는 민간 교육 서비스입니다.";

// TODO: 실제 운영에서는 Cloudflare Stream signed URL 또는 서버 발급 토큰을 사용해 결제자와 관리자만 영상 재생 URL을 받을 수 있도록 구현해야 함.

function getLocalStorageKey(userId: string, courseId: string) {
  return `course-room-progress:${userId}:${courseId}`;
}

const lectureActivityEvent = "resetedu:lecture-activity";
// A lesson counts as completed once 80% of its video has been watched (user decision, 2026-12-13).
const completionThreshold = 80;

function dispatchLectureActivity(active: boolean) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new CustomEvent(lectureActivityEvent, { detail: { active } }));
}

function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function toDateFromUnknown(value: unknown) {
  if (!value) return null;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value : null;
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isFinite(parsed.getTime()) ? parsed : null;
  }
  if (typeof value === "object" && value !== null && "seconds" in value && typeof (value as { seconds?: unknown }).seconds === "number") {
    return new Date((value as { seconds: number }).seconds * 1000);
  }
  return null;
}

function formatDateKey(value: unknown) {
  const date = toDateFromUnknown(value);
  if (!date) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function isLegalAcceptedToday(remote: ProgressRecord | null, local: StoredPlaybackSnapshot | null) {
  const today = getTodayKey();
  return remote?.legalNoticeAcceptedDate === today || formatDateKey(remote?.legalNoticeAcceptedAt) === today || local?.legalAcceptedDate === today;
}

function formatDuration(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainingSeconds = safeSeconds % 60;

  if (hours > 0) {
    return `${hours}시간 ${minutes}분 ${remainingSeconds}초`;
  }

  if (minutes > 0) {
    return `${minutes}분 ${remainingSeconds}초`;
  }

  return `${remainingSeconds}초`;
}

function formatTimestamp(timestamp?: { seconds: number }) {
  if (!timestamp?.seconds) {
    return "저장 대기 중";
  }

  return new Date(timestamp.seconds * 1000).toLocaleString("ko-KR");
}

function delayCourseAccessRetry(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function truncateText(value: string, maxLength: number) {
  if (value.length <= maxLength) {
    return value;
  }

  return value.slice(0, maxLength).trimEnd() + "...";
}


function getRecentPaidEntitlementPaymentId(courseId: string) {
  if (typeof window === "undefined") return "";
  const raw = window.localStorage.getItem("resetedu:recent-paid-entitlement");
  if (!raw) return "";
  try {
    const item = JSON.parse(raw) as { paymentId?: string; orderId?: string; courseId?: string; savedAt?: string };
    const savedAt = item.savedAt ? new Date(item.savedAt).getTime() : 0;
    if (savedAt && Date.now() - savedAt > 7 * 24 * 60 * 60 * 1000) return "";
    if (item.courseId && item.courseId !== courseId) return "";
    return item.paymentId || item.orderId || "";
  } catch {
    return "";
  }
}

async function resolveCloudflareStreamUrl(uid: string, courseId: string) {
  const apiBaseUrl = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL?.replace(/\/$/, "");
  if (!apiBaseUrl) {
    throw new Error("영상 토큰 발급 서버 URL이 설정되지 않았습니다.");
  }

  const user = await requireAuthenticatedUser();
  const idToken = await user.getIdToken(true);
  const params = new URLSearchParams({ uid, courseId, t: String(Date.now()) });
  const paymentId = getRecentPaidEntitlementPaymentId(courseId);
  if (paymentId) params.set("paymentId", paymentId);
  const response = await fetch(`${apiBaseUrl}/api/stream/token?${params.toString()}`, {
    method: "GET",
    headers: { Authorization: "Bearer " + idToken, "Cache-Control": "no-store" },
    cache: "no-store",
  });

  const data = (await response.json().catch(() => ({}))) as { videoUrl?: string; message?: string; error?: string; code?: string };
  if (!response.ok || !data.videoUrl) {
    const error = new Error(data.message || data.error || `Stream token request failed: ${response.status}`);
    (error as Error & { code?: string }).code = data.error || data.code || String(response.status);
    throw error;
  }

  return data.videoUrl;
}
function isVideoPermissionError(error: unknown) {
  const code = String((error as { code?: unknown })?.code || "").toLowerCase();
  const message = error instanceof Error ? error.message : "";
  const permissionCodes = ["enrollment_required", "permission-denied", "no_enrollment", "expired", "inactive_enrollment", "not_started"];
  return permissionCodes.some((item) => code.includes(item)) || message.includes("유효한 수강권") || message.includes("수강권") || message.includes("수강기간");
}

async function resolveCloudflareStreamUrlWithRetry(uid: string, courseId: string) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await resolveCloudflareStreamUrl(uid, courseId);
    } catch (error) {
      lastError = error;
      if (!isVideoPermissionError(error) || attempt === 2) {
        throw error;
      }
      await delayCourseAccessRetry(900 + attempt * 800);
    }
  }
  throw lastError;
}

function getEnrollmentRecordMillis(enrollment: EnrollmentRecord | null | undefined) {
  const value = enrollment?.purchasedAt ?? enrollment?.startsAt ?? enrollment?.createdAt;
  if (!value) return 0;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : 0;
  if (typeof value === "string") {
    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === "object" && value !== null && "seconds" in value && typeof (value as { seconds?: unknown }).seconds === "number") {
    return (value as { seconds: number }).seconds * 1000;
  }
  return 0;
}

function getCourseRoomCourseIdFromEnrollment(enrollment: EnrollmentRecord | null | undefined) {
  const productId = String(enrollment?.productId || "");
  const resolvedProductId = resolveCourseId(productId || null);
  if (isKnownCourseId(resolvedProductId)) return resolvedProductId;
  if (getCourseDefinition(productId)) return productId;
  const resolvedCourseId = resolveCourseId(enrollment?.canonicalCourseId || enrollment?.courseId || null);
  return isKnownCourseId(resolvedCourseId) ? resolvedCourseId : enrollment?.courseId || enrollment?.canonicalCourseId || "";
}

function chooseMostRecentActiveEnrollment(enrollments: EnrollmentRecord[]) {
  return enrollments
    .filter(isEnrollmentActive)
    .sort((a, b) => getEnrollmentRecordMillis(b) - getEnrollmentRecordMillis(a))[0] || null;
}

function formatVideoLoadError(error: unknown) {
  const message = error instanceof Error ? error.message : "강의 영상을 불러오지 못했습니다.";
  if (isVideoPermissionError(error)) {
    return message || "유효한 수강권이 없어 강의 영상을 이용할 수 없습니다.";
  }
  return "강의 영상을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 열어 주세요. 계속 안 되면 010-7727-8619로 알려 주세요.";
}
function toFiniteProgressNumber(value: unknown, fallback = 0) {
  const numeric = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function clampProgressRate(value: unknown) {
  return Math.min(100, Math.max(0, Math.floor(toFiniteProgressNumber(value))));
}

function sanitizeModuleProgressItem(item?: Partial<ModuleProgressState> | null): ModuleProgressState {
  const durationSeconds = Math.max(0, Math.round(toFiniteProgressNumber(item?.durationSeconds)));
  const lastPlaybackPositionSeconds = Math.min(durationSeconds || Number.MAX_SAFE_INTEGER, Math.max(0, Math.round(toFiniteProgressNumber(item?.lastPlaybackPositionSeconds))));
  const watchedSeconds = Math.min(durationSeconds || Number.MAX_SAFE_INTEGER, Math.max(0, Math.round(toFiniteProgressNumber(item?.watchedSeconds)), lastPlaybackPositionSeconds));
  const completionRate = durationSeconds > 0 ? clampProgressRate((watchedSeconds / durationSeconds) * 100) : clampProgressRate(item?.completionRate);
  return {
    watchedSeconds,
    durationSeconds,
    completionRate,
    lastPlaybackPositionSeconds,
    isCompleted: Boolean(item?.isCompleted) || completionRate >= completionThreshold,
  };
}

function buildEmptyModuleProgress(modules = defaultCourse.modules) {
  return Object.fromEntries(
    modules.map((module) => [
      module.id,
      {
        watchedSeconds: 0,
        durationSeconds: 0,
        completionRate: 0,
        lastPlaybackPositionSeconds: 0,
        isCompleted: false,
      },
    ])
  ) as Record<string, ModuleProgressState>;
}

function readLocalSnapshot(userId: string, courseId: string): StoredPlaybackSnapshot | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(getLocalStorageKey(userId, courseId));
  if (!raw) {
    return null;
  }

  try {
    const snapshot = JSON.parse(raw) as StoredPlaybackSnapshot;
    return snapshot.userId === userId ? snapshot : null;
  } catch {
    return null;
  }
}

function mergeModuleProgress(
  base: Record<string, ModuleProgressState>,
  remote?: Record<string, ModuleProgressState>,
  local?: Record<string, ModuleProgressState>,
  preferLocalPlaybackPosition = false
) {
  const merged = { ...base };

  for (const moduleId of Object.keys(base)) {
    const module = { id: moduleId };
    const fallback = base[module.id];
    const legacyModuleId = module.id === "dui-renewal-cbt-lesson-1" ? "dui-lesson-5" : module.id;
    const remoteItem = remote?.[module.id] ?? remote?.[legacyModuleId];
    const localItem = local?.[module.id] ?? local?.[legacyModuleId];
    const safeFallback = sanitizeModuleProgressItem(fallback);
    const safeRemote = sanitizeModuleProgressItem(remoteItem);
    const safeLocal = sanitizeModuleProgressItem(localItem);
    const durationSeconds = Math.max(safeFallback.durationSeconds, safeRemote.durationSeconds, safeLocal.durationSeconds);
    const watchedSeconds = Math.min(
      durationSeconds || Number.MAX_SAFE_INTEGER,
      Math.max(safeRemote.watchedSeconds, safeLocal.watchedSeconds, safeFallback.watchedSeconds)
    );
    const preferredPosition = preferLocalPlaybackPosition && localItem
      ? safeLocal.lastPlaybackPositionSeconds
      : remoteItem
        ? safeRemote.lastPlaybackPositionSeconds
        : safeLocal.lastPlaybackPositionSeconds;
    const lastPlaybackPositionSeconds = Math.min(durationSeconds || Number.MAX_SAFE_INTEGER, preferredPosition);
    const completionRate = durationSeconds > 0 ? clampProgressRate((watchedSeconds / durationSeconds) * 100) : Math.max(safeRemote.completionRate, safeLocal.completionRate, safeFallback.completionRate);

    merged[module.id] = {
      watchedSeconds,
      durationSeconds,
      completionRate,
      lastPlaybackPositionSeconds,
      isCompleted: Boolean(remoteItem?.isCompleted || localItem?.isCompleted) || completionRate >= completionThreshold,
    };
  }

  return merged;
}

function CourseRoomPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedCourseId = searchParams.get("courseId") || "";
  const requestedLessonId = searchParams.get("lesson") || "";
  const hasExplicitCourseId = Boolean(requestedCourseId);
  const canonicalRequestedCourseId = resolveCourseId(requestedCourseId || null);
  const isCanonicalDrugCourseRequest = canonicalRequestedCourseId === "drug-addiction-relapse-prevention";
  const courseIdError = requestedCourseId && !isKnownCourseId(canonicalRequestedCourseId) && !isCanonicalDrugCourseRequest
    ? "지원하지 않는 교육과정입니다. 관리자에게 수강권의 과정 ID를 확인해 주세요."
    : "";
  const effectiveCourseId = courseIdError ? defaultCourse.id : canonicalRequestedCourseId;
  const isCbtAdvancedCourse = effectiveCourseId === DUI_CBT_ADVANCED_COURSE_ID;
  const courseDefinition = getCourseDefinition(effectiveCourseId);
  const [accountCreatedAt, setAccountCreatedAt] = useState<string>();
  const courseModules = useMemo(() => getMemberCourseModules(effectiveCourseId, accountCreatedAt), [effectiveCourseId, accountCreatedAt]);
  const courseTitle = isCbtAdvancedCourse ? "인지행동 개선교육" : courseDefinition?.title || defaultCourse.title;
  const [fullName, setFullName] = useState("");
  const [uid, setUid] = useState("");
  const [caseType, setCaseType] = useState<CaseType>("dui");
  const [selectedModuleId, setSelectedModuleId] = useState("");
  const [moduleProgress, setModuleProgress] = useState<Record<string, ModuleProgressState>>(buildEmptyModuleProgress);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [legalGateChecked, setLegalGateChecked] = useState(false);
  const [reviewAccepted, setReviewAccepted] = useState(false);
  const [purchaseNoticeAccepted, setPurchaseNoticeAccepted] = useState(false);
  const [statusMessage, setStatusMessage] = useState("수강 세션과 저장 상태를 준비하는 중입니다.");
  const [error, setError] = useState("");
  const [result, setResult] = useState<SaveCourseProgressResponse | null>(null);
  const [lastSavedLabel, setLastSavedLabel] = useState("저장 대기 중");
  const [playerReady, setPlayerReady] = useState(false);
  const [playerError, setPlayerError] = useState("");
  const [isManualSaving, setIsManualSaving] = useState(false);
  const [isBackgroundSaving, setIsBackgroundSaving] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoProvider, setVideoProvider] = useState<"storage" | "cloudflare-stream">("storage");
  const [videoExpiresAt, setVideoExpiresAt] = useState<number | null>(null);
  const [isVideoLoading, setIsVideoLoading] = useState(false);
  const [videoLoadRetryTick, setVideoLoadRetryTick] = useState(0);
  const [streamSdkReady, setStreamSdkReady] = useState(false);
  const [accessBlockedMessage, setAccessBlockedMessage] = useState("");
  const [accessChecking, setAccessChecking] = useState(true);
  // Nothing is saved, here or on the server, until the member's record has been read: the empty starting state must never replace it.
  // Holds the course it was read for, so one course's record is never written under another.
  const [recordLoadedFor, setRecordLoadedFor] = useState("");
  const recordLoadedForRef = useRef("");
  const recordLoaded = recordLoadedFor === effectiveCourseId;
  const [adminPreview, setAdminPreview] = useState(false);
  const [resumePromptVisible, setResumePromptVisible] = useState(false);
  const [resumeToast, setResumeToast] = useState("");
  const [progressSyncNotice, setProgressSyncNotice] = useState("");
  const [offline, setOffline] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamIframeRef = useRef<HTMLIFrameElement | null>(null);
  const playerSectionRef = useRef<HTMLDivElement | null>(null);
  const streamPlayerRef = useRef<CloudflareStreamPlayer | null>(null);
  const saveInFlightRef = useRef(false);
  const backupInFlightRef = useRef(false);
  const lastBackupSnapshotRef = useRef<{ lessonId: string; watchedSeconds: number; currentSeconds: number; completionRate: number }>({
    lessonId: "",
    watchedSeconds: -1,
    currentSeconds: -1,
    completionRate: -1,
  });
  const restoreAppliedRef = useRef(false);
  const refreshTimeoutRef = useRef<number | null>(null);
  const resumeToastTimeoutRef = useRef<number | null>(null);
  const lastSavedSnapshotRef = useRef<{ watchedSeconds: number; currentSeconds: number }>({
    watchedSeconds: -1,
    currentSeconds: -1,
  });

  const selectedModule = useMemo(
    () => courseModules.find((module) => module.id === selectedModuleId) ?? courseModules[0],
    [courseModules, selectedModuleId]
  );

  const fullNameRef = useRef(fullName);
  const uidRef = useRef(uid);
  const caseTypeRef = useRef(caseType);
  const legalAcceptedRef = useRef(legalAccepted);
  const reviewAcceptedRef = useRef(reviewAccepted);
  const purchaseNoticeAcceptedRef = useRef(purchaseNoticeAccepted);
  const selectedModuleIdRef = useRef(selectedModuleId);
  const autoPlayNextLessonRef = useRef(false);
  const moduleProgressRef = useRef(moduleProgress);

  useEffect(() => {
    fullNameRef.current = fullName;
  }, [fullName]);

  useEffect(() => {
    uidRef.current = uid;
  }, [uid]);

  useEffect(() => {
    caseTypeRef.current = caseType;
  }, [caseType]);

  useEffect(() => {
    legalAcceptedRef.current = legalAccepted;
  }, [legalAccepted]);

  useEffect(() => {
    reviewAcceptedRef.current = reviewAccepted;
  }, [reviewAccepted]);

  useEffect(() => {
    purchaseNoticeAcceptedRef.current = purchaseNoticeAccepted;
  }, [purchaseNoticeAccepted]);

  useEffect(() => {
    selectedModuleIdRef.current = selectedModuleId;
  }, [selectedModuleId]);

  useEffect(() => {
    moduleProgressRef.current = moduleProgress;
  }, [moduleProgress]);

  const aggregate = useMemo(() => {
    const totalDurationSeconds = courseModules.reduce(
      (sum, module) => sum + toFiniteProgressNumber(moduleProgress[module.id]?.durationSeconds),
      0
    );
    const watchedSeconds = courseModules.reduce(
      (sum, module) => sum + toFiniteProgressNumber(moduleProgress[module.id]?.watchedSeconds),
      0
    );
    const completedModuleCount = courseModules.filter((module) => moduleProgress[module.id]?.isCompleted).length;
    const completionRate = totalDurationSeconds > 0 ? clampProgressRate((watchedSeconds / totalDurationSeconds) * 100) : 0;
    const remainingSeconds = Math.max(totalDurationSeconds - watchedSeconds, 0);

    return {
      totalDurationSeconds,
      watchedSeconds,
      completedModuleCount,
      totalModuleCount: courseModules.length,
      completionRate,
      remainingSeconds,
      isCompleted: completedModuleCount === courseModules.length,
    };
  }, [moduleProgress, courseModules]);

  const selectedModuleIndex = useMemo(() => courseModules.findIndex((module) => module.id === selectedModuleId), [courseModules, selectedModuleId]);
  const previousModule = selectedModuleIndex > 0 ? courseModules[selectedModuleIndex - 1] : null;
  const nextModule = selectedModuleIndex >= 0 && selectedModuleIndex < courseModules.length - 1 ? courseModules[selectedModuleIndex + 1] : null;
  const selectedProgress = moduleProgress[selectedModuleId] ?? buildEmptyModuleProgress(courseModules)[selectedModule?.id ?? courseModules[0]?.id ?? ""] ?? { watchedSeconds: 0, durationSeconds: 1, completionRate: 0, lastPlaybackPositionSeconds: 0, isCompleted: false };
  const selectedProgressRef = useRef(selectedProgress);

  useEffect(() => {
    selectedProgressRef.current = selectedProgress;
  }, [selectedProgress]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setAccessChecking(true);
        setRecordLoadedFor("");
        recordLoadedForRef.current = "";
        setAccessBlockedMessage("");
        setPlayerError("");
        setVideoUrl("");

        if (courseIdError) {
          setError(courseIdError);
          setStatusMessage(courseIdError);
          setAccessChecking(false);
          return;
        }

        const user = await requireAuthenticatedUser();
        const profile = await getUserProfile(user.uid);

        if (cancelled) {
          return;
        }

        setUid(user.uid);
        setAccountCreatedAt(user.metadata.creationTime);
        const courseModules = getMemberCourseModules(effectiveCourseId, user.metadata.creationTime);

        const resolvedName =
          profile?.certificateIdentity?.realName?.trim() ||
          profile?.realName?.trim() ||
          profile?.fullName?.trim() ||
          user.displayName?.trim() ||
          user.email?.split("@")[0] ||
          "회원";

        setFullName(resolvedName);

        const { db } = getFirebaseServices();
        const adminBypass = isSuperAdmin(user);
        setAdminPreview(adminBypass);

        let enrollments = adminBypass ? [] : await getVerifiedUserEnrollments(user, hasExplicitCourseId ? effectiveCourseId : null);
        const matchesEffectiveCourse = (item: EnrollmentRecord) => {
          const acceptedCourseIds = new Set([effectiveCourseId, courseDefinition?.canonicalCourseId].filter(Boolean));
          const resolvedProductId = resolveCourseId(item.productId || null);
          const resolvedCourseId = resolveCourseId(item.canonicalCourseId || item.courseId || null);
          return acceptedCourseIds.has(item.courseId)
            || acceptedCourseIds.has(item.canonicalCourseId || "")
            || acceptedCourseIds.has(resolvedCourseId)
            || acceptedCourseIds.has(resolvedProductId)
            || item.productId === effectiveCourseId;
        };

        if (!hasExplicitCourseId && !adminBypass) {
          const latestActiveEnrollment = chooseMostRecentActiveEnrollment(enrollments);
          const targetCourseId = getCourseRoomCourseIdFromEnrollment(latestActiveEnrollment);
          if (targetCourseId && targetCourseId !== effectiveCourseId) {
            router.replace("/course-room/?v=202607181430&courseId=" + encodeURIComponent(targetCourseId));
            return;
          }
        }

        if (isCanonicalDrugCourseRequest && !adminBypass) {
          const drugEnrollment = enrollments.find((item) => (item.courseId === "drug-addiction-relapse-prevention" || item.canonicalCourseId === "drug-addiction-relapse-prevention") && isEnrollmentActive(item));
          const targetCourseId = getCourseRoomCourseIdFromEnrollment(drugEnrollment);
          if (targetCourseId && targetCourseId !== effectiveCourseId) {
            router.replace("/course-room/?v=202607181430&courseId=" + encodeURIComponent(targetCourseId));
            return;
          }
        }

        let enrollment = enrollments.find((item) => matchesEffectiveCourse(item) && isEnrollmentActive(item)) ?? enrollments.find(matchesEffectiveCourse);
        let allowed = adminBypass || isEnrollmentActive(enrollment);

        if (!allowed) {
          const hasEnrollment = Boolean(enrollment);
          const expired = hasEnrollment && !isEnrollmentActive(enrollment);
          if (expired) {
            const message = "해당 강의의 수강기간이 유효하지 않아 수강할 수 없습니다. 관리자에게 수강권 상태를 확인해 주세요.";
            setAccessBlockedMessage(message);
            setPlayerError(message);
            setAccessChecking(false);
            return;
          }
          setAccessBlockedMessage("");
          setPlayerError("");
          setStatusMessage("수강권 목록 반영이 지연되어 서버 영상 권한을 직접 확인합니다.");
        } else {
          setAccessBlockedMessage("");
        }
        // A member who has just paid has no record yet, and the security rules refuse to read a missing document by its id.
        // The member's own records are listed instead: no record is an empty list, a failed read still throws.
        const progressRows = await getDocsFromServer(query(collection(db, "courseProgress"), where("uid", "==", user.uid)));
        const progressRow = progressRows.docs.find((row) => row.id === user.uid + "_" + effectiveCourseId);
        const remote = progressRow ? (progressRow.data() as ProgressRecord) : null;
        const local = readLocalSnapshot(user.uid, effectiveCourseId);
        const localIsNewest = Boolean(local && Date.parse(local.savedAt) >= Number(remote?.updatedAt?.seconds || 0) * 1000);
        const mergedProgress = mergeModuleProgress(
          buildEmptyModuleProgress(courseModules),
          remote?.moduleProgress,
          local?.moduleProgress,
          localIsNewest
        );
        const storedModuleId = localIsNewest ? local?.selectedModuleId : remote?.lastLessonId || local?.selectedModuleId;
        const savedModuleId = storedModuleId === "dui-lesson-5" && courseModules.some((module) => module.id === "dui-renewal-cbt-lesson-1")
          ? "dui-renewal-cbt-lesson-1"
          : storedModuleId;
        // The classroom links to one lesson; it opens only when the lesson before it is done.
        const requestedIndex = courseModules.findIndex((module) => module.id === requestedLessonId);
        const requestedOpen = requestedIndex === 0 || (requestedIndex > 0 && mergedProgress[courseModules[requestedIndex - 1].id]?.isCompleted);
        const initialModuleId = requestedOpen ? requestedLessonId
          : requestedIndex > 0 ? courseModules.find((module) => !mergedProgress[module.id]?.isCompleted)?.id ?? requestedLessonId
          : savedModuleId && courseModules.some((module) => module.id === savedModuleId)
          ? savedModuleId
          : courseModules[0]?.id ?? "";

        setModuleProgress(mergedProgress);
        setSelectedModuleId(initialModuleId);
        const initialModule = courseModules.find((module) => module.id === initialModuleId) ?? courseModules[0];
        if (initialModule?.cloudflareStreamUid) {
          try {
            setIsVideoLoading(true);
            setPlayerError("");
            setPlayerReady(false);
            setVideoProvider("cloudflare-stream");
            const streamUrl = await resolveCloudflareStreamUrlWithRetry(initialModule.cloudflareStreamUid, effectiveCourseId);
            if (cancelled) return;
            setVideoUrl(streamUrl);
            setVideoExpiresAt(Date.now() + 1000 * 60 * 55);
          } catch (initialVideoError) {
            console.error(initialVideoError);
            if (cancelled) return;
            const message = formatVideoLoadError(initialVideoError);
            setPlayerError(message);
            setStatusMessage(message);
            setVideoProvider("storage");
            setVideoUrl("");
          } finally {
            if (!cancelled) {
              setIsVideoLoading(false);
            }
          }
        }
        setCaseType(remote?.caseType ?? local?.caseType ?? "dui");
        setLegalAccepted(isLegalAcceptedToday(remote, local));
        setReviewAccepted(Boolean(remote?.userReviewAccepted ?? local?.reviewAccepted ?? false));
        setPurchaseNoticeAccepted(Boolean(local?.purchaseNoticeAccepted ?? false));
        setLastSavedLabel(remote?.updatedAt ? formatTimestamp(remote.updatedAt) : local?.savedAt ?? "저장 대기 중");
        setStatusMessage(
          remote?.moduleProgress || local?.moduleProgress
            ? "이전 학습 기록을 불러왔습니다. 원하는 강의를 선택해 이어서 수강할 수 있습니다."
            : "강의실 준비가 완료되었습니다. 온라인 교육실에서 진도와 전체 누적 수강률을 저장할 수 있습니다."
        );
        setRecordLoadedFor(effectiveCourseId);
        recordLoadedForRef.current = effectiveCourseId;
        setAccessChecking(false);
      } catch (sessionError) {
        console.error(sessionError);
        if (!cancelled) {
          const message = sessionError instanceof Error ? sessionError.message : "";
          if (message === "AUTH_LOGIN_REQUIRED") {
            // The waiting screen stays until the sign-in page opens.
            router.replace("/login?next=/course-room");
            return;
          }

          setError("수강 기록을 불러오지 못했습니다. 기록은 그대로 있으니 인터넷 연결을 확인하고 다시 열어 주세요.");
          setStatusMessage("세션 준비에 실패했습니다.");
          setAccessChecking(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [router, requestedCourseId, effectiveCourseId, courseIdError, hasExplicitCourseId]);

  // While the connection is down the save request waits without an answer, so say what happens to the record.
  useEffect(() => {
    const update = () => {
      setOffline(!navigator.onLine);
      if (navigator.onLine) void syncCurrentLessonBackup({ force: true });
    };
    setOffline(!navigator.onLine);
    window.addEventListener("offline", update);
    window.addEventListener("online", update);
    return () => {
      window.removeEventListener("offline", update);
      window.removeEventListener("online", update);
    };
  }, [courseModules]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    // Not before the saved record has been read: the empty starting state would replace what this device kept while offline.
    if (!uid || !recordLoaded) return;
    window.localStorage.setItem(
      getLocalStorageKey(uid, effectiveCourseId),
      JSON.stringify({
        userId: uid,
        caseType,
        selectedModuleId,
        legalAccepted,
        legalAcceptedDate: legalAccepted ? getTodayKey() : "",
        reviewAccepted,
        purchaseNoticeAccepted,
        moduleProgress,
        savedAt: new Date().toISOString(),
      } satisfies StoredPlaybackSnapshot)
    );
  }, [uid, recordLoaded, effectiveCourseId, caseType, selectedModuleId, legalAccepted, reviewAccepted, purchaseNoticeAccepted, moduleProgress]);

  useEffect(() => {
    return () => {
      if (resumeToastTimeoutRef.current) {
        window.clearTimeout(resumeToastTimeoutRef.current);
      }
      dispatchLectureActivity(false);
    };
  }, []);

  function getActivePlaybackSeconds() {
    if (videoProvider === "cloudflare-stream") {
      const player = streamPlayerRef.current;
      return Math.max(0, Math.round(player?.currentTime || selectedProgressRef.current.lastPlaybackPositionSeconds || 0));
    }

    const player = videoRef.current;
    return Math.max(0, Math.round(player?.currentTime || selectedProgressRef.current.lastPlaybackPositionSeconds || 0));
  }

  function buildCurrentLessonProgress() {
    const userId = uidRef.current;
    const lessonId = selectedModuleIdRef.current;
    const item = moduleProgressRef.current[lessonId];

    if (recordLoadedForRef.current !== effectiveCourseId || !userId || !lessonId || !item) {
      return null;
    }

    const currentTime = getActivePlaybackSeconds();
    const duration = Math.max(item.durationSeconds, selectedProgressRef.current.durationSeconds, 1);
    return moduleProgressToLessonProgress(userId, effectiveCourseId, lessonId, {
      ...item,
      durationSeconds: duration,
      lastPlaybackPositionSeconds: Math.min(duration, currentTime),
      watchedSeconds: Math.max(item.watchedSeconds, Math.min(duration, currentTime)),
    });
  }

  function saveCurrentLessonLocally() {
    const progress = buildCurrentLessonProgress();
    if (!progress) return null;
    try {
      const current = moduleProgressRef.current[progress.lessonId];
      const currentModuleProgress = {
        ...current,
        durationSeconds: progress.duration,
        watchedSeconds: Math.max(current?.watchedSeconds ?? 0, progress.currentTime),
        completionRate: Math.max(current?.completionRate ?? 0, progress.progressRate),
        lastPlaybackPositionSeconds: progress.currentTime,
        isCompleted: Boolean(current?.isCompleted || progress.completed),
      };
      const nextModuleProgress = {
        ...moduleProgressRef.current,
        [progress.lessonId]: currentModuleProgress,
      };
      moduleProgressRef.current = nextModuleProgress;
      window.localStorage.setItem("lesson-progress-" + progress.userId + "-" + progress.courseId + "-" + progress.lessonId, JSON.stringify(progress));
      window.localStorage.setItem(
        getLocalStorageKey(progress.userId, progress.courseId),
        JSON.stringify({
          userId: progress.userId,
          caseType: caseTypeRef.current,
          selectedModuleId: progress.lessonId,
          legalAccepted: legalAcceptedRef.current,
          legalAcceptedDate: legalAcceptedRef.current ? getTodayKey() : "",
          reviewAccepted: reviewAcceptedRef.current,
          purchaseNoticeAccepted: purchaseNoticeAcceptedRef.current,
          moduleProgress: nextModuleProgress,
          savedAt: new Date().toISOString(),
        } satisfies StoredPlaybackSnapshot)
      );
    } catch {
      // localStorage 저장 실패는 수강을 막지 않습니다.
    }
    return progress;
  }

  async function syncCurrentLessonBackup(options?: { force?: boolean }) {
    const progress = saveCurrentLessonLocally();
    // Only the timer waits for an earlier save. A pause, the end of a lesson and leaving the page are always sent:
    // on a slow connection they were dropped, and the last finished lesson was missing. Firestore keeps their order.
    if (!progress || (backupInFlightRef.current && !options?.force)) return;

    const totalWatchedSeconds = courseModules.reduce(
      (sum, module) => sum + (moduleProgressRef.current[module.id]?.watchedSeconds ?? 0),
      0
    );
    const totalDurationSeconds = courseModules.reduce(
      (sum, module) => sum + (moduleProgressRef.current[module.id]?.durationSeconds ?? 0),
      0
    );
    const completionRate = totalDurationSeconds > 0 ? Math.floor((totalWatchedSeconds / totalDurationSeconds) * 100) : 0;
    const currentSnapshot = {
      lessonId: progress.lessonId,
      watchedSeconds: totalWatchedSeconds,
      currentSeconds: progress.currentTime,
      completionRate,
    };
    const previousSnapshot = lastBackupSnapshotRef.current;

    if (
      !options?.force &&
      previousSnapshot.lessonId === currentSnapshot.lessonId &&
      previousSnapshot.watchedSeconds === currentSnapshot.watchedSeconds &&
      previousSnapshot.currentSeconds === currentSnapshot.currentSeconds &&
      previousSnapshot.completionRate === currentSnapshot.completionRate
    ) {
      return;
    }

    backupInFlightRef.current = true;
    try {
      const snapshotResult = await saveCourseProgressSnapshot(progress.userId, progress.courseId, moduleProgressRef.current, {
        lastLessonId: progress.lessonId,
        lastLessonTime: progress.currentTime,
        courseModules,
      });

      if (!snapshotResult.ok) {
        setProgressSyncNotice("진도 저장이 일시적으로 지연되었습니다. 네트워크 연결 후 자동으로 다시 저장됩니다.");
      } else {
        lastBackupSnapshotRef.current = currentSnapshot;
        setProgressSyncNotice("");
      }
    } finally {
      backupInFlightRef.current = false;
    }
  }

  function showResumeNotice(resumeTime: number, durationSeconds: number) {
    if (resumeTime <= 5) return;
    setResumePromptVisible(true);
    setResumeToast("이전 시청 위치부터 이어집니다.");
    if (resumeToastTimeoutRef.current) {
      window.clearTimeout(resumeToastTimeoutRef.current);
    }
    resumeToastTimeoutRef.current = window.setTimeout(() => setResumeToast(""), 3000);

    if (durationSeconds > 0 && resumeTime >= durationSeconds - 10) {
      setStatusMessage("이전에 거의 끝까지 시청했습니다. 이어보기 또는 처음부터 보기를 선택할 수 있습니다.");
    } else {
      setStatusMessage("이전에 보던 위치부터 이어서 수강할 수 있습니다.");
    }
  }

  function seekSelectedPlayback(seconds: number, options?: { play?: boolean; hidePrompt?: boolean }) {
    const safeSeconds = Math.max(0, Math.round(seconds));

    if (videoProvider === "cloudflare-stream") {
      const player = streamPlayerRef.current;
      if (player) {
        player.currentTime = safeSeconds;
      }
    } else if (videoRef.current) {
      videoRef.current.currentTime = safeSeconds;
      if (options?.play) {
        void videoRef.current.play().catch(() => undefined);
      }
    }

    updateSelectedModuleProgress({ watchedSeconds: safeSeconds, lastPlaybackPositionSeconds: safeSeconds });
    window.setTimeout(() => void syncCurrentLessonBackup({ force: true }), 0);
    if (options?.hidePrompt) {
      setResumePromptVisible(false);
    }
  }

  function handleResumeFromSavedPosition() {
    seekSelectedPlayback(selectedProgressRef.current.lastPlaybackPositionSeconds, { play: true, hidePrompt: true });
    setStatusMessage("이전에 보던 위치부터 이어서 수강합니다. 진도는 자동으로 저장됩니다.");
  }

  function handleRestartCurrentLesson() {
    seekSelectedPlayback(0, { play: true, hidePrompt: true });
    setStatusMessage("처음부터 다시 재생합니다. 기존 진도율은 유지되며 다시 시청하면서 업데이트됩니다.");
  }

  function handleMoveAdjacentLesson(moduleId: string | null | undefined) {
    if (!moduleId) return;
    handleSelectModule(moduleId);
  }

  // The timers and the page-exit listener are set once. They must call the functions of the latest render: those of the
  // first one know no sign-up date and count the lessons of earlier members, which saved a finished course as unfinished.
  const latestSaveRef = useRef({ local: saveCurrentLessonLocally, backup: syncCurrentLessonBackup, persist: persistProgress });
  latestSaveRef.current = { local: saveCurrentLessonLocally, backup: syncCurrentLessonBackup, persist: persistProgress };

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePageExit = () => {
      latestSaveRef.current.local();
      void latestSaveRef.current.backup({ force: true });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        handlePageExit();
      }
    };

    window.addEventListener("beforeunload", handlePageExit);
    window.addEventListener("pagehide", handlePageExit);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("beforeunload", handlePageExit);
      window.removeEventListener("pagehide", handlePageExit);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!uid || !selectedModule || accessChecking) {
      return;
    }

    let cancelled = false;

    const loadVideo = async () => {
      try {
        setIsVideoLoading(true);
        setPlayerError("");
        setPlayerReady(false);
        restoreAppliedRef.current = false;
        setResumePromptVisible(false);
        setResumeToast("");

        if (accessBlockedMessage) {
          setVideoProvider("storage");
          setVideoUrl("");
          setPlayerError(accessBlockedMessage);
          setStatusMessage(accessBlockedMessage);
          return;
        }

        if (selectedModule.cloudflareStreamUid) {
          if (cancelled) {
            return;
          }

          const streamUrl = await resolveCloudflareStreamUrlWithRetry(selectedModule.cloudflareStreamUid, effectiveCourseId);

          if (cancelled) {
            return;
          }

          setVideoProvider("cloudflare-stream");
          setVideoUrl(streamUrl);
          setVideoExpiresAt(Date.now() + 1000 * 60 * 55);
          setModuleProgress((prev) => ({
            ...prev,
            [selectedModule.id]: {
              ...prev[selectedModule.id],
              durationSeconds: prev[selectedModule.id]?.durationSeconds ?? 0,
            },
          }));
        } else {
          const { functions } = getFirebaseServices();
          const callable = httpsCallable<{ courseId: string; moduleId: string }, GetCourseVideoAccessResponse>(functions, "getCourseVideoAccess");
          const response = await callable({ courseId: effectiveCourseId, moduleId: selectedModule.id });

          if (cancelled) {
            return;
          }

          setVideoProvider(response.data.provider ?? "storage");
          setVideoUrl(response.data.videoUrl);
          setVideoExpiresAt(response.data.expiresAt);
          setModuleProgress((prev) => ({
            ...prev,
            [selectedModule.id]: {
              ...prev[selectedModule.id],
              durationSeconds: Math.max(prev[selectedModule.id]?.durationSeconds ?? 0, response.data.durationHintSeconds || 0),
            },
          }));
        }
        setStatusMessage(`${selectedModule.title} 재생 준비가 완료되었습니다. 강의별 진도와 전체 누적 수강률이 함께 저장됩니다.`);
      } catch (videoLoadError) {
        console.error(videoLoadError);
        if (!cancelled) {
          const message = formatVideoLoadError(videoLoadError);
          setPlayerError(message);
          setStatusMessage(message);
          setVideoProvider("storage");
          setVideoUrl("");
        }
      } finally {
        if (!cancelled) {
          setIsVideoLoading(false);
        }
      }
    };

    void loadVideo();

    return () => {
      cancelled = true;
    };
  }, [uid, selectedModule, selectedModuleId, effectiveCourseId, accessBlockedMessage, accessChecking, videoLoadRetryTick]);

  useEffect(() => {
    if (accessChecking || accessBlockedMessage || videoUrl || isVideoLoading || playerError) {
      return;
    }
    if (!uid || !selectedModule) {
      return;
    }

    const retryTimer = window.setTimeout(() => {
      setStatusMessage("영상 요청이 지연되어 다시 시도합니다.");
      setVideoLoadRetryTick((value) => value + 1);
    }, 1200);

    return () => window.clearTimeout(retryTimer);
  }, [accessChecking, accessBlockedMessage, videoUrl, isVideoLoading, playerError, uid, selectedModule, selectedModuleId]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.Stream) {
      setStreamSdkReady(true);
    }
  }, []);

  useEffect(() => {
    if (videoProvider !== "cloudflare-stream" || !videoUrl || !streamSdkReady || !selectedModule) {
      return;
    }

    const iframe = streamIframeRef.current;
    const createPlayer = typeof window !== "undefined" ? window.Stream : undefined;

    if (!iframe || !createPlayer) {
      return;
    }

    const player = createPlayer(iframe);
    streamPlayerRef.current = player;

    const handleStreamLoadedMetadata = () => {
      const progress = selectedProgressRef.current;
      const actualDuration = Math.max(Math.round(player.duration || 0), progress.durationSeconds, 1);
      updateSelectedModuleProgress({ durationSeconds: actualDuration });
      setPlayerReady(true);

      if (autoPlayNextLessonRef.current) {
        autoPlayNextLessonRef.current = false;
        Promise.resolve(player.play()).catch(() => {
          setStatusMessage("다음 강의가 준비되었습니다. 재생 버튼을 눌러 이어서 수강해 주세요.");
        });
      }

      if (!restoreAppliedRef.current) {
        restoreAppliedRef.current = true;
        const resumeTime = Math.min(progress.lastPlaybackPositionSeconds, Math.max(actualDuration - 1, 0));
        player.currentTime = resumeTime;
        showResumeNotice(resumeTime, actualDuration);
      }
    };

    const handleStreamTimeUpdate = () => {
      const progress = selectedProgressRef.current;
      const durationSeconds = Math.max(Math.round(player.duration || 0), progress.durationSeconds, 1);
      const currentSeconds = Math.min(Math.max(player.currentTime || 0, 0), durationSeconds);
      updateSelectedModuleProgress({
        durationSeconds,
        watchedSeconds: Math.max(progress.watchedSeconds, currentSeconds),
        lastPlaybackPositionSeconds: currentSeconds,
      });
    };

    const handleStreamPlay = () => {
      trackCourseStart(effectiveCourseId, selectedModule?.id);
      dispatchLectureActivity(true);
    };

    const handleStreamPause = () => {
      dispatchLectureActivity(false);
      void syncCurrentLessonBackup({ force: true });
      void persistProgress("pause");
    };

    const handleStreamEnded = () => {
      dispatchLectureActivity(false);
      const progress = selectedProgressRef.current;
      const durationSeconds = Math.max(Math.round(player.duration || 0), progress.durationSeconds, 1);
      updateSelectedModuleProgress({
        durationSeconds,
        watchedSeconds: durationSeconds,
        lastPlaybackPositionSeconds: durationSeconds,
        isCompleted: true,
      });
      setTimeout(async () => {
        await syncCurrentLessonBackup({ force: true });
        void persistProgress("ended");
        const currentIndex = courseModules.findIndex((module) => module.id === selectedModuleIdRef.current);
        const followingModule = currentIndex >= 0 ? courseModules[currentIndex + 1] : null;
        if (followingModule) {
          autoPlayNextLessonRef.current = true;
          setStatusMessage("현재 강의 진도를 저장하고 다음 강의를 자동으로 재생합니다.");
          setSelectedModuleId(followingModule.id);
          setVideoProvider("storage");
          setVideoUrl("");
          setPlayerReady(false);
        }
      }, 0);
    };

    player.addEventListener("loadedmetadata", handleStreamLoadedMetadata);
    player.addEventListener("timeupdate", handleStreamTimeUpdate);
    player.addEventListener("play", handleStreamPlay);
    player.addEventListener("pause", handleStreamPause);
    player.addEventListener("ended", handleStreamEnded);

    return () => {
      player.removeEventListener("loadedmetadata", handleStreamLoadedMetadata);
      player.removeEventListener("timeupdate", handleStreamTimeUpdate);
      player.removeEventListener("play", handleStreamPlay);
      player.removeEventListener("pause", handleStreamPause);
      player.removeEventListener("ended", handleStreamEnded);
      streamPlayerRef.current = null;
      dispatchLectureActivity(false);
    };
  }, [videoProvider, videoUrl, streamSdkReady, selectedModule]);

  useEffect(() => {
    const localTimer = window.setInterval(() => {
      latestSaveRef.current.local();
    }, 3000);
    const firestoreBackupTimer = window.setInterval(() => {
      void latestSaveRef.current.backup();
    }, 30000);
    const verifiedSaveTimer = window.setInterval(() => {
      void latestSaveRef.current.persist("auto");
    }, 60000);

    return () => {
      window.clearInterval(localTimer);
      window.clearInterval(firestoreBackupTimer);
      window.clearInterval(verifiedSaveTimer);
    };
  }, []);

  useEffect(() => {
    if (!videoExpiresAt || !selectedModule) {
      return;
    }

    if (refreshTimeoutRef.current) {
      window.clearTimeout(refreshTimeoutRef.current);
    }

    const delay = Math.max(videoExpiresAt - Date.now() - 60_000, 5_000);
    refreshTimeoutRef.current = window.setTimeout(() => {
      const player = videoRef.current;
      const preservedTime = player?.currentTime ?? selectedProgress.lastPlaybackPositionSeconds;
      const wasPlaying = Boolean(player && !player.paused && !player.ended);

      const refresh = async () => {
        try {
          if (selectedModule.cloudflareStreamUid) {
            const streamUrl = await resolveCloudflareStreamUrlWithRetry(selectedModule.cloudflareStreamUid, effectiveCourseId);
            setVideoProvider("cloudflare-stream");
            setVideoUrl(streamUrl);
            setVideoExpiresAt(Date.now() + 1000 * 60 * 55);
          } else {
            const { functions } = getFirebaseServices();
            const callable = httpsCallable<{ courseId: string; moduleId: string }, GetCourseVideoAccessResponse>(functions, "getCourseVideoAccess");
            const response = await callable({ courseId: effectiveCourseId, moduleId: selectedModule.id });
            setVideoProvider(response.data.provider ?? "storage");
            setVideoUrl(response.data.videoUrl);
            setVideoExpiresAt(response.data.expiresAt);
          }
          window.setTimeout(() => {
            const nextPlayer = videoRef.current;
            if (!nextPlayer) {
              return;
            }
            nextPlayer.currentTime = preservedTime;
            if (wasPlaying) {
              void nextPlayer.play().catch(() => undefined);
            }
          }, 150);
        } catch (refreshError) {
          console.error(refreshError);
        }
      };

      void refresh();
    }, delay);

    return () => {
      if (refreshTimeoutRef.current) {
        window.clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, [videoExpiresAt, selectedModule, selectedProgress.lastPlaybackPositionSeconds]);

  async function persistProgress(mode: "auto" | "pause" | "ended" | "manual") {
    if (recordLoadedForRef.current !== effectiveCourseId || !uidRef.current || !fullNameRef.current.trim()) {
      return;
    }

    const activeModuleId = selectedModuleIdRef.current;
    const activeProgress = moduleProgressRef.current[activeModuleId];
    const totalDurationSeconds = courseModules.reduce(
      (sum, module) => sum + toFiniteProgressNumber(moduleProgressRef.current[module.id]?.durationSeconds),
      0
    );
    const totalWatchedSeconds = courseModules.reduce(
      (sum, module) => sum + toFiniteProgressNumber(moduleProgressRef.current[module.id]?.watchedSeconds),
      0
    );
    const completionRate = totalDurationSeconds > 0 ? clampProgressRate((totalWatchedSeconds / totalDurationSeconds) * 100) : 0;
    const isCompleted = courseModules.every((module) => moduleProgressRef.current[module.id]?.isCompleted);

    if (
      mode === "auto" &&
      totalWatchedSeconds === lastSavedSnapshotRef.current.watchedSeconds &&
      activeProgress?.lastPlaybackPositionSeconds === lastSavedSnapshotRef.current.currentSeconds
    ) {
      return;
    }

    if (saveInFlightRef.current) {
      return;
    }

    saveInFlightRef.current = true;
    if (mode === "manual") {
      setIsManualSaving(true);
      setError("");
    } else {
      setIsBackgroundSaving(true);
    }

    try {
      const { functions } = getFirebaseServices();
      const callable = httpsCallable<
        {
          courseId: string;
          courseTitle: string;
          caseType: CaseType;
          watchedSeconds: number;
          durationSeconds: number;
          lastPlaybackPositionSeconds: number;
          completionRate: number;
          isCompleted: boolean;
          legalAccepted: boolean;
          userReviewAccepted: boolean;
          moduleProgress: Record<string, ModuleProgressState>;
        },
        SaveCourseProgressResponse
      >(functions, "saveCourseProgress");

      const response = await callable({
        courseId: effectiveCourseId,
        courseTitle: courseTitle,
        caseType: caseTypeRef.current,
        watchedSeconds: totalWatchedSeconds,
        durationSeconds: totalDurationSeconds,
        lastPlaybackPositionSeconds: activeProgress?.lastPlaybackPositionSeconds ?? 0,
        completionRate,
        isCompleted,
        legalAccepted: legalAcceptedRef.current,
        userReviewAccepted: reviewAcceptedRef.current,
        moduleProgress: moduleProgressRef.current,
      });

      lastSavedSnapshotRef.current = {
        watchedSeconds: totalWatchedSeconds,
        currentSeconds: activeProgress?.lastPlaybackPositionSeconds ?? 0,
      };
      setLastSavedLabel(new Date().toLocaleString("ko-KR"));
      setResult(response.data);
      void syncCurrentLessonBackup({ force: mode !== "auto" });

      if (response.data.isCompleted) {
        trackCourseComplete(effectiveCourseId);
      }

      if (response.data.issuedCertificates.length) {
        setStatusMessage(courseTitle + " 강의를 모두 들었습니다. 수료증을 뽑을 수 있습니다.");
      } else if (response.data.isCompleted && !response.data.paymentVerified) {
        setStatusMessage("수강 정보가 확인되면 수료 문서 발급이 자동으로 이어집니다.");
      } else if (response.data.isCompleted && !response.data.certificateEligible) {
        setStatusMessage("수료 문서 발급을 위해 필수 동의 항목을 확인해 주세요.");
      } else if (mode === "manual") {
        setStatusMessage("현재 강의별 진도와 전체 누적 수강률이 저장되었습니다.");
      }
    } catch (saveError) {
      console.error(saveError);
      const message = saveError instanceof Error ? saveError.message : "학습 진행 저장 중 문제가 발생했습니다.";
      saveCurrentLessonLocally();
      void syncCurrentLessonBackup({ force: mode !== "auto" });
      if (mode === "manual") {
        setError(message);
      } else {
        setStatusMessage("진도 저장이 일시적으로 지연되었습니다. 네트워크 연결 후 자동으로 다시 저장됩니다.");
      }
    } finally {
      saveInFlightRef.current = false;
      setIsManualSaving(false);
      setIsBackgroundSaving(false);
    }
  }

  function updateSelectedModuleProgress(update: Partial<ModuleProgressState>) {
    if (!selectedModule) {
      return;
    }

    setModuleProgress((prev) => {
      const current = prev[selectedModule.id] ?? { watchedSeconds: 0, durationSeconds: 1, completionRate: 0, lastPlaybackPositionSeconds: 0, isCompleted: false };
      const durationSeconds = Math.max(1, Math.round(toFiniteProgressNumber(update.durationSeconds, current.durationSeconds)));
      const lastPlaybackPositionSeconds = Math.min(
        durationSeconds,
        Math.max(0, Math.round(toFiniteProgressNumber(update.lastPlaybackPositionSeconds, current.lastPlaybackPositionSeconds)))
      );
      const watchedSeconds = Math.min(
        durationSeconds,
        Math.max(0, Math.round(toFiniteProgressNumber(update.watchedSeconds, current.watchedSeconds)), lastPlaybackPositionSeconds, toFiniteProgressNumber(current.watchedSeconds))
      );
      const completionRate = clampProgressRate((watchedSeconds / durationSeconds) * 100);
      const next = {
        ...prev,
        [selectedModule.id]: {
          watchedSeconds,
          durationSeconds,
          completionRate,
          lastPlaybackPositionSeconds,
          isCompleted: Boolean(update.isCompleted) || completionRate >= completionThreshold,
        },
      };
      moduleProgressRef.current = next;
      return next;
    });
  }

  const handleLoadedMetadata = () => {
    const player = videoRef.current;
    if (!player || !selectedModule) {
      return;
    }

    const actualDuration = Math.max(Math.round(player.duration || 0), selectedProgress.durationSeconds, 1);
    updateSelectedModuleProgress({ durationSeconds: actualDuration });
    setPlayerReady(true);

    if (autoPlayNextLessonRef.current) {
      autoPlayNextLessonRef.current = false;
      void player.play().catch(() => {
        setStatusMessage("다음 강의가 준비되었습니다. 재생 버튼을 눌러 이어서 수강해 주세요.");
      });
    }

    if (!restoreAppliedRef.current) {
      restoreAppliedRef.current = true;
      const resumeTime = Math.min(selectedProgress.lastPlaybackPositionSeconds, Math.max(actualDuration - 1, 0));
      player.currentTime = resumeTime;
      showResumeNotice(resumeTime, actualDuration);
    }
  };

  const handleTimeUpdate = () => {
    const player = videoRef.current;
    if (!player) {
      return;
    }

    const progress = selectedProgressRef.current;
    const durationSeconds = Math.max(Math.round(player.duration || 0), progress.durationSeconds, 1);
    const currentSeconds = Math.min(Math.max(player.currentTime, 0), durationSeconds);
    updateSelectedModuleProgress({
      durationSeconds,
      watchedSeconds: Math.max(progress.watchedSeconds, currentSeconds),
      lastPlaybackPositionSeconds: currentSeconds,
    });
  };

  const handleSeeked = () => {
    handleTimeUpdate();
    window.setTimeout(() => void syncCurrentLessonBackup(), 0);
  };

  const handlePlay = () => {
    trackCourseStart(effectiveCourseId, selectedModule?.id);
    dispatchLectureActivity(true);
  };

  const handlePause = () => {
    dispatchLectureActivity(false);
    void syncCurrentLessonBackup({ force: true });
    void persistProgress("pause");
  };

  const handleEnded = () => {
    dispatchLectureActivity(false);
    const player = videoRef.current;
    const durationSeconds = Math.max(Math.round(player?.duration || 0), selectedProgress.durationSeconds, 1);
    updateSelectedModuleProgress({
      durationSeconds,
      watchedSeconds: durationSeconds,
      lastPlaybackPositionSeconds: durationSeconds,
      isCompleted: true,
    });
    setTimeout(async () => {
      await syncCurrentLessonBackup({ force: true });
      void persistProgress("ended");
      if (nextModule) {
        autoPlayNextLessonRef.current = true;
        setStatusMessage("현재 강의 진도를 저장하고 다음 강의를 자동으로 재생합니다.");
        setSelectedModuleId(nextModule.id);
        setVideoProvider("storage");
        setVideoUrl("");
        setPlayerReady(false);
      }
    }, 0);
  };

  const handleSelectModule = (moduleId: string) => {
    if (moduleId === selectedModuleId) {
      playerSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (!legalAccepted) {
      setStatusMessage("수강 전 안내 사항을 먼저 확인해 주세요.");
      return;
    }

    const moduleIndex = courseModules.findIndex((module) => module.id === moduleId);
    const previousModule = moduleIndex > 0 ? courseModules[moduleIndex - 1] : null;
    if (previousModule && !moduleProgress[previousModule.id]?.isCompleted) {
      setStatusMessage("잠금 강의입니다. 바로 이전 강의를 완료하면 순차적으로 열립니다.");
      return;
    }

    const player = videoRef.current;
    if (player && !player.paused) {
      player.pause();
    }
    dispatchLectureActivity(false);
    setSelectedModuleId(moduleId);
    setVideoProvider("storage");
    setVideoUrl("");
    setPlayerReady(false);
    window.setTimeout(() => {
      playerSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const handlePlaySelectedLesson = () => {
    playerSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

    if (!videoUrl || isVideoLoading) {
      setStatusMessage("선택한 강의 영상을 준비하고 있습니다. 잠시 후 영상의 재생 버튼을 눌러 주세요.");
      return;
    }

    if (videoProvider === "cloudflare-stream") {
      const player = streamPlayerRef.current;
      if (player) {
        Promise.resolve(player.play()).catch(() => {
          setStatusMessage("영상 화면 가운데의 재생 버튼을 눌러 수강을 시작해 주세요.");
        });
      } else {
        setStatusMessage("영상 화면 가운데의 재생 버튼을 눌러 수강을 시작해 주세요.");
      }
      return;
    }

    const player = videoRef.current;
    if (player) {
      void player.play().catch(() => {
        setStatusMessage("영상 화면 가운데의 재생 버튼을 눌러 수강을 시작해 주세요.");
      });
    }
  };

  const legalGateOpen = !legalAccepted;
  const handleLegalGateAccept = async () => {
    setLegalAccepted(true);
    setLegalGateChecked(false);
    setStatusMessage("수강 안내 확인이 완료되었습니다. 강의실 이용을 시작할 수 있습니다.");

    if (!uidRef.current) {
      return;
    }

    try {
      const { db } = getFirebaseServices();
      await setDoc(
        doc(db, "courseProgress", `${uidRef.current}_${effectiveCourseId}`),
        {
          uid: uidRef.current,
          courseId: effectiveCourseId,
          courseTitle: courseTitle,
          caseType: caseTypeRef.current,
          legalDisclaimerAccepted: true,
          legalNoticeAcceptedAt: serverTimestamp(),
          legalNoticeAcceptedDate: getTodayKey(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setLastSavedLabel(new Date().toLocaleString("ko-KR"));
    } catch (acceptError) {
      console.error(acceptError);
      setStatusMessage("고지 동의는 현재 화면에 저장되었습니다. 서버 저장은 다음 진도 저장 때 다시 시도됩니다.");
    }
  };

  if (accessChecking) return <CourseRoomFallback />;

  if (accessBlockedMessage) {
    return (
      <main className={styles.flow}>
        <div className={styles.narrow}>
          <section className={styles.card}>
            <h1>강의를 열 수 없습니다</h1>
            <p className={styles.lead}>{accessBlockedMessage}</p>
            <div className={styles.actions}>
              <Link href="/dashboard/" className={styles.yellowButton}>내 강의실로 가기</Link>
              <Link href="/courses/" className={styles.outlineButton}>교육 고르기</Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  if (!recordLoaded) {
    return (
      <main className={styles.flow}>
        <div className={styles.narrow}>
          <section className={styles.card}>
            <h1>강의를 열 수 없습니다</h1>
            <p className={styles.lead} role="alert">{error || "수강 기록을 불러오지 못했습니다. 다시 열어 주세요."}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.yellowButton} onClick={() => window.location.reload()}>다시 열기</button>
              <Link href="/dashboard/" className={styles.outlineButton}>내 강의실로 가기</Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  const lessonNumber = Math.max(selectedModuleIndex, 0) + 1;
  const lessonRate = Math.floor(selectedProgress.completionRate);
  const lessonDone = selectedProgress.isCompleted;
  const remainingLessons = aggregate.totalModuleCount - aggregate.completedModuleCount;
  const certificateHref = "/certificate/?courseId=" + encodeURIComponent(isCbtAdvancedCourse ? defaultCourse.id : effectiveCourseId) + "&documentType=completion";
  const playLabel = isVideoLoading ? "강의를 준비하고 있습니다..." : selectedProgress.lastPlaybackPositionSeconds > 5 ? "이어서 보기" : "강의 보기";
  const lessonTitle = selectedModule?.title.replace(/^\d+강\.\s*/, "") ?? "";

  return (
    <main className={styles.flow}>
      <Script
        src="https://embed.cloudflarestream.com/embed/sdk.latest.js"
        strategy="afterInteractive"
        onLoad={() => setStreamSdkReady(true)}
        onError={() => setStatusMessage("강의 플레이어 스크립트를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.")}
      />
      {legalGateOpen ? (
        <div className={styles.gate}>
          <section role="dialog" aria-modal="true" aria-labelledby="course-notice-title">
            <h2 id="course-notice-title">강의를 듣기 전에 확인해 주세요</h2>
            <p className={styles.lead}>{disclaimer}</p>
            <p className={styles.lead}>이수 확인 자료는 수강 사실과 학습 기록을 정리하는 자료입니다.</p>
            <label className={styles.checkRow}>
              <input type="checkbox" autoFocus checked={legalGateChecked} onChange={(event) => setLegalGateChecked(event.target.checked)} />
              <span>위 안내를 확인했습니다.</span>
            </label>
            <div className={styles.outputActions}>
              <button type="button" disabled={!legalGateChecked} onClick={() => void handleLegalGateAccept()} className={styles.yellowButton}>강의 시작하기</button>
              <Link href="/dashboard/" className={styles.link}>← 내 강의실로 돌아가기</Link>
            </div>
          </section>
        </div>
      ) : null}

      <div className={styles.wide} inert={legalGateOpen}>
        <p><Link href="/dashboard/" className={styles.link}>← 내 강의실</Link></p>
        <h1>{courseTitle}</h1>
        {adminPreview ? <p className={styles.small}>관리자 접근</p> : null}
        {offline ? <p className={styles.errorBox} role="alert">인터넷이 끊겼습니다. 여기까지 본 기록은 이 기기에 남아 있고, 다시 연결되면 저장합니다.</p>
          : progressSyncNotice ? <p className={styles.errorBox} role="alert">{progressSyncNotice}</p> : null}
        {error ? <p className={styles.errorBox} role="alert">{error}</p> : null}

        <div className={styles.lessonGrid}>
          <section className={styles.card} aria-labelledby="lesson-title">
            <h2 id="lesson-title">{lessonNumber}강. {lessonTitle}</h2>
            <div ref={playerSectionRef} className={styles.player} style={{ marginTop: 14, scrollMarginTop: 90 }}>
              {videoUrl ? (
                videoProvider === "cloudflare-stream" ? (
                  <iframe
                    ref={streamIframeRef}
                    key={`${selectedModuleId}:${videoUrl}`}
                    src={videoUrl}
                    title={selectedModule?.title ?? "강의 영상"}
                    allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    onLoad={() => {
                      setPlayerReady(true);
                      setStatusMessage("강의를 볼 준비가 됐습니다.");
                    }}
                  />
                ) : (
                  <video
                    ref={videoRef}
                    key={`${selectedModuleId}:${videoUrl}`}
                    src={videoUrl}
                    controls
                    controlsList="nodownload noplaybackrate"
                    disablePictureInPicture
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={handleLoadedMetadata}
                    onPlay={handlePlay}
                    onTimeUpdate={handleTimeUpdate}
                    onSeeked={handleSeeked}
                    onPause={handlePause}
                    onEnded={handleEnded}
                    onContextMenu={(event) => event.preventDefault()}
                  />
                )
              ) : (
                <div className={styles.playerMessage} role={playerError ? "alert" : "status"}>{isVideoLoading ? "강의 영상을 불러오고 있습니다." : playerError || "강의 영상을 준비하고 있습니다."}</div>
              )}
            </div>

            <div style={{ marginTop: 18 }}>
              <p className={styles.choiceHead} aria-live="polite">
                <span>{lessonDone ? "이 강의를 다 들었어요" : `이 강의를 ${lessonRate}% 봤어요`}</span>
                {lessonDone ? null : <span>{Math.max(completionThreshold - lessonRate, 1)}% 더 보면 완료</span>}
              </p>
              <div className={styles.barMark}>
                <div className={styles.bar} role="progressbar" aria-label="이 강의를 본 정도" aria-valuemin={0} aria-valuemax={100} aria-valuenow={lessonRate}><span style={{ width: `${lessonRate}%` }} /></div>
              </div>
              <span className={styles.markLabel}>{completionThreshold}% 완료 기준</span>
            </div>

            <div className={styles.outputActions}>
              {!lessonDone ? (
                <button type="button" className={styles.yellowButton} disabled={!selectedModule || isVideoLoading} onClick={handlePlaySelectedLesson}>▶ {playLabel}</button>
              ) : nextModule ? (
                <button type="button" className={styles.yellowButton} onClick={() => handleMoveAdjacentLesson(nextModule.id)}>다음 {lessonNumber + 1}강 듣기</button>
              ) : aggregate.isCompleted ? (
                <Link href={certificateHref} className={styles.yellowButton}>수료증 뽑으러 가기</Link>
              ) : (
                <Link href="/dashboard/" className={styles.yellowButton}>남은 강의 보러 가기</Link>
              )}
              {lessonDone ? <button type="button" className={styles.outlineButton} disabled={isVideoLoading} onClick={handlePlaySelectedLesson}>이 강의 다시 보기</button> : null}
            </div>
            <div className={styles.buttonPair}>
              <button type="button" className={styles.smallButton} disabled={!previousModule} onClick={() => handleMoveAdjacentLesson(previousModule?.id)}>← 이전 강의</button>
              {lessonDone && nextModule ? null : <button type="button" className={styles.smallButton} disabled={!nextModule || !lessonDone} onClick={() => handleMoveAdjacentLesson(nextModule?.id)}>다음 강의 →</button>}
            </div>

            {resumePromptVisible ? (
              <div className={styles.noticeBox}>
                <p>지난번에 {formatDuration(selectedProgress.lastPlaybackPositionSeconds)}까지 봤습니다.</p>
                <div className={styles.buttonPair}>
                  <button type="button" className={styles.blueButton} onClick={handleResumeFromSavedPosition}>그곳부터 보기</button>
                  <button type="button" className={styles.smallButton} onClick={handleRestartCurrentLesson}>처음부터 보기</button>
                </div>
              </div>
            ) : null}
            {resumeToast ? <p className={styles.noticeBox} role="status">{resumeToast}</p> : null}
            <p className={styles.hint} role="status">{statusMessage}</p>
            <p className={styles.small}>본 곳은 저절로 저장됩니다. 마지막 저장: {lastSavedLabel}{isBackgroundSaving ? " (저장 중)" : ""}</p>
            <button type="button" className={styles.link} onClick={() => void persistProgress("manual")} disabled={isManualSaving || !playerReady}>{isManualSaving ? "저장하고 있습니다..." : "지금 저장하기"}</button>
          </section>

          <section className={styles.card} aria-labelledby="lesson-list-title">
            <h2 id="lesson-list-title">강의 목록</h2>
            <p className={styles.lead}>{remainingLessons ? `${aggregate.totalModuleCount}강 중 ${aggregate.completedModuleCount}강을 들었어요. ${remainingLessons}강 남았습니다.` : "강의를 모두 들었어요."}</p>
            <ul className={styles.rows}>
              {courseModules.map((module, index) => {
                const progress = moduleProgress[module.id];
                const locked = index > 0 && !moduleProgress[courseModules[index - 1].id]?.isCompleted;
                const current = module.id === selectedModuleId;
                return (
                  <li key={module.id}>
                    <button type="button" className={styles.row} disabled={locked} aria-current={current ? "true" : undefined} onClick={() => handleSelectModule(module.id)}>
                      <span>{index + 1}강. {module.title.replace(/^\d+강\.\s*/, "")}</span>
                      <span className={styles.state} data-done={Boolean(progress?.isCompleted)}>{progress?.isCompleted ? "✓ 다 들었어요" : locked ? "앞 강의 먼저" : progress?.completionRate ? `${Math.floor(progress.completionRate)}% 들었어요` : current ? "지금 강의" : "아직 안 들었어요"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className={styles.hint}>계획서와 서약서 등 직접 쓰는 서류는 결제 후 바로 쓰고 뽑을 수 있습니다. 수료증은 강의를 모두 들으면 나옵니다.</p>
            <div className={styles.buttonPair}><Link href={"/dashboard/#documents-" + effectiveCourseId} className={styles.smallButton}>내 서류 보기</Link></div>
          </section>
        </div>
      </div>
    </main>
  );
}

function CourseRoomFallback() {
  return (
    <main className={styles.flow}>
      <div className={styles.narrow}><p className={styles.noticeBox} role="status">수강권 정보를 먼저 확인하고 있습니다.</p></div>
    </main>
  );
}

export default function CourseRoomPage() {
  return (
    <Suspense fallback={<CourseRoomFallback />}>
      <CourseRoomPageContent />
    </Suspense>
  );
}
