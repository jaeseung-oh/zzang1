"use client";

import Link from "next/link";
import { saveCourseProgressSnapshot } from "@/lib/course/progress-service";
import { useRouter } from "next/navigation";
import {
  collection,
  getDocs,
  query,
  where,
  QuerySnapshot,
  DocumentData,
  DocumentSnapshot,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  DUI_CBT_ADVANCED_COURSE_ID,
  allCourseCatalog,
  defaultCourse,
  getCourseApplyHref,
  getCourseDefinition,
  getMemberCourseModules,
} from "@/lib/course/catalog";
import { getFirebaseServices } from "@/lib/firebase/client";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import styles from "@/app/components/flow/flow.module.css";
import { getUserProfile } from "@/lib/firebase/user-profile";
import { getUserDisplayName } from "@/lib/user-identity";
import { getCertificateLock } from "@/lib/course/document-rules";
import {
  getVerifiedActiveUserEnrollments,
  isEnrollmentActive,
  resolveCourseId,
  type EnrollmentRecord,
} from "@/lib/course/enrollment-service";
import { isSuperAdmin } from "@/lib/auth/auth-role-service";
import {
  getPreventionDocumentsForEnrollment,
  isPreventionDocumentsEnrollment,
} from "@/lib/course/prevention-documents";
import { normalizeCourseDisplayText } from "@/lib/course/display-names";
import FamilyInfoEditor from "@/app/components/family-info-editor";
import {
  getApplicationProductDisplayName,
  isCounselingProductId,
} from "@/lib/course/application-products";
import { paymentConfig } from "@/lib/payment/config";

type ModuleProgressState = {
  watchedSeconds: number;
  durationSeconds: number;
  completionRate: number;
  lastPlaybackPositionSeconds: number;
  isCompleted: boolean;
};

type ProgressRecord = {
  courseId: string;
  completionRate: number;
  watchedSeconds: number;
  durationSeconds?: number;
  remainingSeconds?: number;
  lastPlaybackPositionSeconds?: number;
  completedModuleCount?: number;
  lastLessonId?: string;
  totalModuleCount?: number;
  moduleProgress?: Record<string, ModuleProgressState>;
  isCompleted: boolean;
  updatedAt?: { seconds: number };
};

type CertificateRecord = {
  id: string;
  documentType?: string;
  courseId?: string;
  issueNumber?: string;
  certificateNo?: string;
  courseTitle?: string;
  issuedAt?: { seconds: number };
  certificateIssuedAt?: { seconds: number };
};

/** The document types a member may read; the same list as the certificates rule in firestore.rules. */
const READABLE_CERTIFICATE_TYPES = ["completion", "course-certificate", "cbt-completion", "cbt-detail", "attendance"];

const nonDisplayFamilyPackageCourseIds = new Set([
  "dui-family-counseling-comprehensive",
  "sexual-offense-family-counseling-comprehensive",
  "digital-sexual-crime-family-counseling-comprehensive",
  "violence-family-counseling-comprehensive",
]);

type EnrollmentListItem = EnrollmentRecord & { id?: string; planId?: string };

function formatCertificateNoForDisplay(value: string) {
  return value.replace(/(^|-)SEX(?=-|$)/gi, "$1PREV");
}

function maskFirestoreSegment(value: string) {
  if (!value) return "";
  if (value.length <= 8) return value.slice(0, 2) + "***";
  return value.slice(0, 4) + "***" + value.slice(-4);
}

function maskFirestorePath(path: string) {
  return path
    .split("/")
    .map((segment, index) =>
      index % 2 === 1 ? maskFirestoreSegment(segment) : segment,
    )
    .join("/");
}

function logFirestoreFailure(
  operation: "getDoc" | "getDocs",
  path: string,
  error: unknown,
) {
  const errorLike = error as { code?: unknown; message?: unknown };
  console.error("[dashboard:firestore]", {
    operation,
    path: maskFirestorePath(path),
    code: typeof errorLike?.code === "string" ? errorLike.code : undefined,
    message:
      typeof errorLike?.message === "string"
        ? errorLike.message
        : "Firestore request failed",
  });
}

function toDate(value: unknown) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isFinite(parsed.getTime()) ? parsed : null;
  }
  if (
    typeof value === "object" &&
    value !== null &&
    "seconds" in value &&
    typeof (value as { seconds?: unknown }).seconds === "number"
  ) {
    return new Date((value as { seconds: number }).seconds * 1000);
  }
  return null;
}

function formatDateOnly(value: unknown) {
  const date = toDate(value);
  if (!date) return "-";
  return date.toLocaleDateString("ko-KR");
}

function getCourseRoomCourseId(enrollment: EnrollmentListItem) {
  const productId = String(enrollment.productId || "");
  if (productId) {
    const resolvedProductId = resolveCourseId(productId);
    if (
      resolvedProductId === DUI_CBT_ADVANCED_COURSE_ID ||
      getCourseDefinition(resolvedProductId)
    )
      return resolvedProductId;
    if (getCourseDefinition(productId)) return productId;
  }
  const resolvedCourseId = resolveCourseId(
    enrollment.canonicalCourseId || enrollment.courseId || null,
  );
  return resolvedCourseId === DUI_CBT_ADVANCED_COURSE_ID ||
    getCourseDefinition(resolvedCourseId)
    ? resolvedCourseId
    : enrollment.courseId || defaultCourse.id;
}

function getEnrollmentCourseDefinition(enrollment: EnrollmentListItem) {
  const courseRoomCourseId = getCourseRoomCourseId(enrollment);
  return (
    getCourseDefinition(courseRoomCourseId) ||
    getCourseDefinition(
      resolveCourseId(enrollment.productId || enrollment.courseId || null),
    ) ||
    getCourseDefinition(enrollment.courseId)
  );
}

function getEnrollmentCertificateCourseId(enrollment: EnrollmentListItem) {
  if (enrollment.productId) {
    const resolvedProductId = resolveCourseId(enrollment.productId);
    if (getCourseDefinition(resolvedProductId)) return resolvedProductId;
  }
  return (
    getEnrollmentCourseDefinition(enrollment)?.id ||
    resolveCourseId(
      enrollment.canonicalCourseId || enrollment.courseId || null,
    ) ||
    enrollment.courseId ||
    defaultCourse.id
  );
}

type DashboardDocumentAction = {
  key: string;
  title: string;
  description: string;
  href: string;
  printHref: string;
  pdfHref: string;
  /** Set for certificates only: they open after the lessons. */
  certificate?: { courseId: string; documentType: string };
};

function getDashboardCertificateHref(
  courseId: string,
  documentType = "completion",
  mode?: "print" | "pdf",
) {
  const params = new URLSearchParams({ courseId, documentType });
  if (mode === "print") params.set("print", "1");
  if (mode === "pdf") params.set("pdf", "1");
  return "/certificate?" + params.toString();
}

function getDashboardMaterialHref(
  documentId: string,
  courseId: string,
  mode?: "print" | "pdf",
) {
  const params = new URLSearchParams({ type: documentId, courseId });
  if (mode === "print") params.set("print", "1");
  if (mode === "pdf") params.set("pdf", "1");
  return "/prevention-documents?" + params.toString();
}

function getEnrollmentDocumentActions(
  enrollment: EnrollmentListItem,
): DashboardDocumentAction[] {
  const actions = new Map<string, DashboardDocumentAction>();
  const certificateCourseId = getEnrollmentCertificateCourseId(enrollment);
  const course = getEnrollmentCourseDefinition(enrollment);
  const isFamilyCourse =
    certificateCourseId.startsWith("family-") ||
    course?.categoryId?.startsWith("family-");
  const isAdvancedEquivalent = isAdvancedEquivalentEnrollment(enrollment);
  const certificateDocuments =
    certificateCourseId === DUI_CBT_ADVANCED_COURSE_ID
      ? [
          {
            type: "course-certificate" as const,
            title: (defaultCourse.certificateTitle || defaultCourse.title) + " 수료증", courseId: defaultCourse.id,
          },
        ]
      : course?.documents?.length
        ? course.documents
        : [
            {
              type: "course-certificate" as const,
              title:
                (course?.certificateTitle || enrollment.courseTitle || "교육") +
                " 수료증",
              courseId: certificateCourseId,
            },
          ];

  const addCertificateDocument = (document: {
    type: "course-certificate" | "cbt-completion" | "cbt-detail";
    title: string;
    courseId?: string;
  }) => {
    const documentType =
      document.type === "cbt-completion" || document.type === "cbt-detail"
        ? document.type
        : "completion";
    const courseId = document.courseId || certificateCourseId;
    const key = "certificate:" + courseId + ":" + documentType;
    actions.set(key, {
      key,
      title: document.title,
      description:
        documentType === "completion"
          ? "수료증 출력 및 PDF 저장"
          : "심화이수과정 이수 서류 출력 및 PDF 저장",
      href: getDashboardCertificateHref(courseId, documentType),
      printHref: getDashboardCertificateHref(courseId, documentType, "print"),
      pdfHref: getDashboardCertificateHref(courseId, documentType, "pdf"),
      certificate: { courseId, documentType },
    });
  };

  certificateDocuments.forEach((document) => {
    addCertificateDocument(document);
  });

  if (isAdvancedEquivalent) {
    const advancedDocumentCourseId =
      certificateCourseId === defaultCourse.id
        ? DUI_CBT_ADVANCED_COURSE_ID
        : certificateCourseId;
    addCertificateDocument({
      type: "cbt-completion", title: "인지행동기반 재발방지교육 이수증",
      courseId: advancedDocumentCourseId,
    });
    addCertificateDocument({
      type: "cbt-detail", title: "재범방지 교육 이수 상세 내역서",
      courseId: advancedDocumentCourseId,
    });
    if (!advancedDocumentCourseId.includes("legal-compliance-awareness")) {
      addCertificateDocument({
        type: "course-certificate",
        title: "준법의식 교육 수료증",
        courseId: "legal-compliance-awareness-basic",
      });
    }
    const reflectionGuideHref =
      "/resources/reflection-guide?courseId=" +
      encodeURIComponent(certificateCourseId);
    actions.set("advanced:reflection-guide:" + certificateCourseId, {
      key: "advanced:reflection-guide:" + certificateCourseId,
      title: "반성문 자기점검 및 작성 참고자료",
      description: "심화이수과정·심리상담 종합과정 참고자료 열람 및 인쇄",
      href: reflectionGuideHref,
      printHref: reflectionGuideHref,
      pdfHref: reflectionGuideHref,
    });
  }

  if (certificateCourseId === "alcohol-relapse-prevention") {
    addCertificateDocument({
      type: "course-certificate",
      title: "알코올 문제 이해 및 재발예방교육 수료증",
      courseId: certificateCourseId,
    });
  }

  if (!isFamilyCourse && isPreventionDocumentsEnrollment(enrollment)) {
    getPreventionDocumentsForEnrollment(enrollment).forEach((document) => {
      const key = "material:" + certificateCourseId + ":" + document.id;
      actions.set(key, {
        key,
        title: document.title,
        description: document.advancedOnly
          ? "심화이수과정 작성자료 출력 및 PDF 저장"
          : "기본 수료과정 작성자료 출력 및 PDF 저장",
        href: getDashboardMaterialHref(document.id, certificateCourseId),
        printHref: getDashboardMaterialHref(
          document.id,
          certificateCourseId,
          "print",
        ),
        pdfHref: getDashboardMaterialHref(
          document.id,
          certificateCourseId,
          "pdf",
        ),
      });
    });
  }

  const familyPlanId = String(enrollment.planId || "");
  const isFamilyPractice =
    isFamilyCourse &&
    (familyPlanId === "family-practice" ||
      familyPlanId === "family-counseling" ||
      familyPlanId === "included-family-course");
  if (isFamilyCourse) {
    addCertificateDocument({
      type: "course-certificate",
      title: "가족교육 수료증",
      courseId: certificateCourseId,
    });
  }
  if (isFamilyPractice) {
    const familyDocumentsHref =
      "/family-education/documents?courseId=" +
      encodeURIComponent(certificateCourseId);
    actions.set("family:documents:" + certificateCourseId, {
      key: "family:documents:" + certificateCourseId,
      title: "가족 실천계획서 · 가족 탄원서 작성 및 예시자료",
      description: "가족교육 실천형 제공자료 작성, 인쇄 및 PDF 저장",
      href: familyDocumentsHref,
      printHref: familyDocumentsHref,
      pdfHref: familyDocumentsHref,
    });
  }

  return Array.from(actions.values());
}

function getEnrollmentDisplayTitle(enrollment?: EnrollmentListItem | null) {
  if (!enrollment) return defaultCourse.title;
  return String(
    normalizeCourseDisplayText(
      getApplicationProductDisplayName(enrollment),
    ),
  );
}

function isAdvancedEquivalentEnrollment(enrollment: EnrollmentListItem) {
  const productId = String(enrollment.productId || "");
  const resolvedProductId = resolveCourseId(productId || null);
  const resolvedCourseId = resolveCourseId(
    enrollment.canonicalCourseId || enrollment.courseId || null,
  );
  const title = String(
    enrollment.productTitle || enrollment.courseTitle || "",
  ).replace(/\s/g, "");
  const course = getEnrollmentCourseDefinition(enrollment);
  const isIncludedCourse =
    Boolean(enrollment.includedByProductId) ||
    String(enrollment.planId || "").startsWith("included-");
  return (
    resolvedProductId === DUI_CBT_ADVANCED_COURSE_ID ||
    resolvedCourseId === DUI_CBT_ADVANCED_COURSE_ID ||
    productId === "dui-cbt-counseling" ||
    productId === "dui-cbt-advanced" ||
    course?.level === "advanced" ||
    (!isIncludedCourse && (title.includes("심리상담종합과정") ||
        title.includes("심화이수과정") ||
        title.includes("충실준비과정") ||
        title.includes("충실 준비과정")))
  );
}

function getDashboardEnrollmentPriority(enrollment: EnrollmentListItem) {
  if (isAdvancedEquivalentEnrollment(enrollment)) return 0;
  if (
    enrollment.includedByProductId ||
    enrollment.includedWithProductId ||
    enrollment.includedWithEnrollmentId ||
    enrollment.includedWithOrderId
  )
    return 2;
  return 1;
}

function getEnrollmentStatusLabel(enrollment: EnrollmentRecord) {
  if (isEnrollmentActive(enrollment)) return "수강 가능";
  const status = String(
    enrollment.enrollmentStatus ||
      enrollment.accessStatus ||
      enrollment.paymentStatus ||
      "",
  ).toLowerCase();
  if (status === "refunded") return "환불";
  if (status === "cancelled" || status === "canceled") return "취소";
  if (status === "expired") return "만료";
  const expiresAt = toDate(enrollment.expiresAt);
  if (expiresAt && expiresAt.getTime() < Date.now()) return "만료";
  return "이용 불가";
}

function buildAdminPreviewEnrollments(): EnrollmentListItem[] {
  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setFullYear(expiresAt.getFullYear() + 10);

  const courseEnrollments = allCourseCatalog.map((course) => ({
    id: "admin-preview-" + course.id,
    userId: "admin-preview",
    courseId: course.id,
    courseTitle: course.title,
    productId:
      course.productId ||
      (course.id === defaultCourse.id ? "dui-cbt-basic" : course.id),
    productTitle:
      course.level === "advanced" ? "심화이수과정" : "기본 수료과정",
    paymentStatus: "paid",
    enrollmentStatus: "active" as const,
    accessStatus: "active" as const,
    purchasedAt: now,
    expiresAt,
    certificateAvailable: true,
    amount: course.priceKrw,
    progress: 0,
    completedLessons: 0,
    totalLessons: course.modules.length,
  }));

  return [
    ...courseEnrollments,
    {
      id: "admin-preview-" + DUI_CBT_ADVANCED_COURSE_ID,
      userId: "admin-preview",
      courseId: DUI_CBT_ADVANCED_COURSE_ID,
      courseTitle: "음주운전 재범방지교육 심화이수과정",
      productId: "dui-cbt-advanced",
      productTitle: "심화이수과정",
      paymentStatus: "paid",
      enrollmentStatus: "active" as const,
      accessStatus: "active" as const,
      purchasedAt: now,
      expiresAt,
      certificateAvailable: true,
      amount: 99000,
      progress: 0,
      completedLessons: 0,
      totalLessons: 2,
    },
  ];
}

const documentLabels: Record<string, string> = {
  "cbt-completion": "인지행동기반 재발방지교육 이수증",
  "cbt-detail": "재범방지 교육 이수 상세 내역서",
};

const COUNSELING_STATUS: Record<string, string> = { submitted: "상담 신청 완료", reviewing: "상담사 검토 중", followup_requested: "추가 상담 필요", followup_answered: "추가 답변 완료", phone_scheduling: "유선상담 일정 조율 중", phone_confirmation: "유선 확인 필요", completed: "상담 진행 완료", documents_preparing: "상담문서 작성 중", documents_emailed: "상담문서 제공 완료" };

/** One paid course: its lessons as the lesson screen counts them for this member, and how far the member got. */
function buildRoom(enrollment: EnrollmentListItem, progressRows: ProgressRecord[], accountCreatedAt?: string) {
  const courseId = resolveCourseId(getCourseRoomCourseId(enrollment));
  const modules = getMemberCourseModules(courseId, accountCreatedAt);
  const row = progressRows.find((item) => item.courseId === courseId)
    || progressRows.find((item) => [getCourseRoomCourseId(enrollment), enrollment.courseId, enrollment.canonicalCourseId].includes(item.courseId));
  const progressRate = Math.max(enrollment.progress ?? 0, row?.completionRate ?? 0);
  const completed = progressRate >= 100 || Boolean(row?.isCompleted);
  const countOnly = row?.moduleProgress ? 0 : Math.min(row?.completedModuleCount ?? enrollment.completedLessons ?? 0, modules.length);
  const states = modules.map((module, index) => {
    const item = row?.moduleProgress?.[module.id] ?? (module.id === "dui-renewal-cbt-lesson-1" ? row?.moduleProgress?.["dui-lesson-5"] : undefined);
    return { done: completed || Boolean(item?.isCompleted) || index < countOnly, rate: Math.floor(item?.completionRate ?? 0) };
  });
  const lessons = modules.map((module, index) => ({
    id: module.id,
    number: index + 1,
    title: module.title.replace(/^\d+강\.\s*/, ""),
    ...states[index],
    open: index === 0 || states[index - 1].done,
  }));
  const isFamilyEducation = Boolean(getEnrollmentCourseDefinition(enrollment)?.categoryId?.startsWith("family-") || String(enrollment.courseId || "").startsWith("family-"));
  return { enrollment, active: isEnrollmentActive(enrollment), courseId, modules, lessons, doneCount: states.filter((state) => state.done).length, progressRate, completed, isFamilyEducation };
}

/**
 * The lesson screen once saved finished courses against the longer lesson list of earlier members, so the record says
 * unfinished although every lesson of this member is done. Such a record is saved again with the member's own lessons,
 * because the server opens the certificate from the record. A record with a lesson left is never touched.
 */
async function correctFinishedRecord(uid: string, row: ProgressRecord, accountCreatedAt?: string) {
  const saved = row.moduleProgress;
  if (row.isCompleted || !saved) return;
  const courseModules = getMemberCourseModules(row.courseId, accountCreatedAt);
  if (!courseModules.length || !courseModules.every((module) => saved[module.id]?.isCompleted)) return;
  const result = await Promise.race([
    saveCourseProgressSnapshot(uid, row.courseId, saved, { courseModules, lastLessonId: row.lastLessonId, lastLessonTime: row.lastPlaybackPositionSeconds }),
    new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 8000)),
  ]);
  if (!result?.ok) return;
  const { isCompleted, completionRate, completedModuleCount, totalModuleCount } = result.progress;
  Object.assign(row, { isCompleted, completionRate, completedModuleCount, totalModuleCount });
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recordState, setRecordState] = useState<"loading" | "ready" | "failed">("loading");
  const [uid, setUid] = useState("");
  const [accountCreatedAt, setAccountCreatedAt] = useState<string>();
  const [documentPolicy, setDocumentPolicy] = useState("");
  const [progressRows, setProgressRows] = useState<ProgressRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentListItem[]>([]);
  const [memberName, setMemberName] = useState("");
  const [adminPreview, setAdminPreview] = useState(false);
  const [counselingStatus, setCounselingStatus] = useState<string | null>(null);
  const [dailyReflectionEligible, setDailyReflectionEligible] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const user = await requireAuthenticatedUser();
        const { db } = getFirebaseServices();
        const isAdmin = isSuperAdmin(user);
        let enrollments: EnrollmentRecord[];
        try {
          enrollments = await getVerifiedActiveUserEnrollments(user);
        } catch (firstLookupError) {
          console.warn(
            "[dashboard:enrollments] initial lookup failed; retrying once",
            firstLookupError,
          );
          await new Promise((resolve) => window.setTimeout(resolve, 500));
          enrollments = await getVerifiedActiveUserEnrollments(user);
        }

        if (cancelled) {
          return;
        }

        setAdminPreview(isAdmin);
        setMemberName(String(user.displayName || "").trim());
        setUid(user.uid);
        setAccountCreatedAt(user.metadata.creationTime);
        setEnrollments(enrollments as EnrollmentListItem[]);
        setLoading(false);

        void getUserProfile(user.uid)
          .then((profile) => {
            if (cancelled || !profile) return;
            setMemberName((current) => getUserDisplayName(profile) || current);
            setDocumentPolicy(String((profile as { documentEligibilityPolicy?: string }).documentEligibilityPolicy || ""));
          })
          .catch((profileError) => logFirestoreFailure("getDoc", "users/<uid>", profileError));

        const loadCounseling = async () => {
          const hasCounseling = enrollments.some(
            (enrollment) =>
              isEnrollmentActive(enrollment) &&
              [
                enrollment.productId,
                enrollment.includedByProductId,
                enrollment.includedWithProductId,
              ].some((id) => isCounselingProductId(String(id || ""))),
          );
          if (hasCounseling && paymentConfig.confirmUrl) {
            const counselingBase = paymentConfig.confirmUrl.replace(
              /\/api\/payments\/confirm$/,
              "",
            );
            const counselingResponse = await fetch(
              counselingBase + "/api/counseling/me",
              {
                headers: { Authorization: `Bearer ${await user.getIdToken()}` },
                cache: "no-store",
              },
            ).catch(() => null);
            if (counselingResponse?.ok) {
              const counselingData = await counselingResponse.json();
              if (!cancelled)
                setCounselingStatus(
                  counselingData.request?.status || "method_required",
                );
            }
            const reflectionResponse = await fetch(
              counselingBase + "/api/daily-reflections",
              {
                headers: { Authorization: `Bearer ${await user.getIdToken()}` },
                cache: "no-store",
              },
            ).catch(() => null);
            if (reflectionResponse?.ok) {
              const reflectionData = await reflectionResponse.json();
              if (!cancelled)
                setDailyReflectionEligible(Boolean(reflectionData.eligible));
            }
          }
        };
        void loadCounseling().catch((counselingError) => console.error("[dashboard:counseling]", counselingError));

        const targetCourseIds = new Set(
          enrollments.flatMap((enrollment) => [getEnrollmentCertificateCourseId(enrollment), resolveCourseId(getCourseRoomCourseId(enrollment))]),
        );
        const [
          progressSnapshotResult,
          certificatesResult,
        ] = await Promise.allSettled([
          getDocs(
            query(
              collection(db, "courseProgress"),
              where("uid", "==", user.uid),
            ),
          ).catch((error) => {
            logFirestoreFailure("getDocs", "courseProgress?uid=<uid>", error);
            return null;
          }),
          // firestore.rules allows this list only when the query itself names the owner and these document types.
          getDocs(
            query(collection(db, "certificates"), where("uid", "==", user.uid), where("documentType", "in", READABLE_CERTIFICATE_TYPES)),
          ).catch((error) => {
            logFirestoreFailure("getDocs", "certificates?uid=<uid>", error);
            return null;
          }),
        ]);

        const newProgressRows: ProgressRecord[] = [];
        const newCertificates: CertificateRecord[] = [];

        if (
          progressSnapshotResult.status === "fulfilled" &&
          progressSnapshotResult.value
        ) {
          progressSnapshotResult.value.docs.forEach((doc) => {
            const row = doc.data() as ProgressRecord;
            if (targetCourseIds.has(row.courseId)) newProgressRows.push(row);
          });
        }

        if (certificatesResult.status === "fulfilled" && certificatesResult.value) {
          certificatesResult.value.docs.forEach((doc) => {
            const row = { id: doc.id, ...(doc.data() as Omit<CertificateRecord, "id">) };
            const courseId = String((row as CertificateRecord & { courseId?: string }).courseId || "");
            // Documents that come with an advanced course carry another course ID.
            if (!courseId || targetCourseIds.has(courseId) || courseId === defaultCourse.id || courseId === "legal-compliance-awareness-basic") newCertificates.push(row);
          });
        }

        await Promise.all(newProgressRows.map((row) => correctFinishedRecord(user.uid, row, user.metadata.creationTime)));

        if (cancelled) return;
        setProgressRows(newProgressRows);
        setCertificates(newCertificates);
        setRecordState(progressSnapshotResult.status === "fulfilled" && progressSnapshotResult.value ? "ready" : "failed");
      } catch (loadError) {
        console.error(loadError);
        if (!cancelled) {
          const message = loadError instanceof Error ? loadError.message : "";
          if (message === "AUTH_LOGIN_REQUIRED") {
            router.replace("/login?next=/dashboard");
            setError("로그인한 회원만 내 강의실을 볼 수 있습니다.");
            return;
          }

          setError(
            message ||
              "수강권 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // The education bought last comes first. Courses of one package share its payment and stay together.
  const getPurchaseKey = (enrollment: EnrollmentListItem) => String(enrollment.paymentId || enrollment.orderId || "");
  const purchaseTimes = new Map<string, number>();
  for (const enrollment of enrollments) {
    const key = getPurchaseKey(enrollment);
    if (key) purchaseTimes.set(key, Math.max(purchaseTimes.get(key) || 0, toDate(enrollment.purchasedAt)?.getTime() || 0));
  }
  const getPurchaseTime = (enrollment: EnrollmentListItem) => purchaseTimes.get(getPurchaseKey(enrollment)) ?? (toDate(enrollment.purchasedAt)?.getTime() || 0);
  const displayEnrollments = (
    adminPreview ? buildAdminPreviewEnrollments() : enrollments
  )
    .filter((enrollment) => {
      const courseId = String(
        enrollment.courseId || enrollment.canonicalCourseId || "",
      );
      if (nonDisplayFamilyPackageCourseIds.has(courseId)) return false;
    if (courseId === "alcohol-relapse-prevention" && enrollment.includedByProductId === "dui-family-counseling-comprehensive")
        return false;
      return true;
    })
    .sort((a, b) => {
      const newest = getPurchaseTime(b) - getPurchaseTime(a);
      if (newest) return newest;
      const aPackage = String(a.includedByProductId || "");
      const bPackage = String(b.includedByProductId || "");
      if (aPackage && bPackage && aPackage !== bPackage)
        return aPackage.localeCompare(bPackage);
      if (aPackage !== bPackage) return aPackage ? -1 : 1;
      return (
        getDashboardEnrollmentPriority(a) - getDashboardEnrollmentPriority(b)
      );
    });
  const counselingEnrollment = enrollments.find(
    (enrollment) =>
      isEnrollmentActive(enrollment) &&
      [
        enrollment.productId,
        enrollment.includedByProductId,
        enrollment.includedWithProductId,
      ].some((id) => isCounselingProductId(String(id || ""))),
  );
  const counselingNotRequested = counselingStatus === null || counselingStatus === "method_required" || counselingStatus === "written_draft";
  const rooms = displayEnrollments.map((enrollment) => buildRoom(enrollment, progressRows, accountCreatedAt));
  // One yellow button on the screen: the first course that still has lessons.
  const mainRoom = rooms.find((room) => room.active && !room.completed) || null;
  const shownCertificateIds = new Set<string>();

  return (
    <main className={styles.flow}>
      <div className={styles.wide}>
        <div className={styles.topLine}>
          <h1>내 강의실</h1>
          <Link href="/login/" className={styles.link}>내 정보 보기</Link>
        </div>
        {memberName ? <p className={styles.lead}>{memberName}님, 듣던 곳부터 이어서 들으면 됩니다.</p> : null}
        {adminPreview ? <p className={styles.noticeBox}>관리자 계정은 모든 강의를 볼 수 있습니다.</p> : null}
        {loading ? <p className={styles.noticeBox} role="status">수강 중인 교육을 불러오고 있습니다. 잠시만 기다려 주세요.</p> : null}
        {error ? (
          <div className={styles.errorBox} role="alert">
            <p>{error}</p>
            <button type="button" className={styles.smallButton} onClick={() => window.location.reload()}>다시 불러오기</button>
          </div>
        ) : null}
        {!loading && !error && recordState === "failed" ? <p className={styles.errorBox} role="alert">수강 기록을 불러오지 못했습니다. 기록은 그대로 남아 있습니다. 인터넷을 확인하고 새로고침해 주세요.</p> : null}

        {!loading && !error && !displayEnrollments.some(isEnrollmentActive) ? (
          <section className={styles.card}>
            <h2>지금 들을 수 있는 교육이 없습니다</h2>
            <p className={styles.lead}>입금 확인을 기다리는 중이라면 확인이 끝난 뒤 이곳에 나옵니다.</p>
            <div className={styles.actions}>
              <Link href="/courses/" className={styles.yellowButton}>교육 고르기</Link>
            </div>
          </section>
        ) : null}

        {!loading && !error ? rooms.map((room) => {
          const { enrollment, active, completed, modules, lessons, doneCount, progressRate, isFamilyEducation } = room;
          const remaining = Math.max(modules.length - doneCount, 0);
          const familyPlanId = String(enrollment.planId || "");
          const familyProductId = String(enrollment.productId || "");
          const isDirectFamilyCertificatePlan = isFamilyEducation && (familyPlanId === "family-basic" || familyPlanId === "family-practice" || familyProductId.endsWith("-basic") || familyProductId.endsWith("-practice"));
          const certificateOpen = !isFamilyEducation || completed || isDirectFamilyCertificatePlan;
          const lock = certificateOpen
            ? getCertificateLock({ purchasedAt: toDate(enrollment.purchasedAt), completed: completed || adminPreview, remainingLessons: remaining, progressRate, policy: documentPolicy })
            : `${remaining}강 남음`;
          const documents = active ? getEnrollmentDocumentActions(enrollment) : [];
          const expiresAt = toDate(enrollment.expiresAt);
          const daysLeft = expiresAt ? Math.ceil((expiresAt.getTime() - Date.now()) / 86_400_000) : null;
          const next = lessons.find((lesson) => !lesson.done);
          const roomHref = "/course-room/?v=202607181430&courseId=" + encodeURIComponent(room.courseId);
          const ready = recordState !== "loading";
          return (
            <article key={(enrollment.id || enrollment.courseId) + (enrollment.paymentId || enrollment.orderId || "")} className={styles.card}>
              <h2>{getEnrollmentDisplayTitle(enrollment)}</h2>
              {enrollment.includedByProductId ? <p className={styles.small}>종합과정 포함 강의</p> : null}
              {!active ? (
                <>
                  <p className={styles.lead}>{getEnrollmentStatusLabel(enrollment)} 상태라 강의를 들을 수 없습니다.</p>
                  <div className={styles.buttonPair}><Link href={getCourseApplyHref(enrollment.courseId)} className={styles.smallButton}>다시 신청하기</Link></div>
                </>
              ) : (
                <>
                  {ready ? (
                    <>
                      <p className={styles.lead}>
                        {completed ? `${modules.length}강을 모두 들었어요. 이제 수료증을 뽑을 수 있습니다.`
                          : doneCount ? `${modules.length}강 중 ${doneCount}강을 들었어요. ${remaining}강 남았습니다.`
                            : `모두 ${modules.length}강입니다. 1강부터 들으면 됩니다.`}
                      </p>
                      <div className={styles.bar} role="progressbar" aria-label="들은 강의" aria-valuemin={0} aria-valuemax={modules.length} aria-valuenow={doneCount} aria-valuetext={`${modules.length}강 중 ${doneCount}강`}><span style={{ width: `${modules.length ? (doneCount / modules.length) * 100 : 0}%` }} /></div>
                    </>
                  ) : <p className={styles.lead} role="status">수강 기록을 불러오고 있습니다.</p>}
                  {expiresAt && daysLeft !== null ? <p className={styles.hint}>{formatDateOnly(expiresAt)}까지 들을 수 있습니다{daysLeft <= 90 ? ` (${daysLeft}일 남음)` : ""}.</p> : null}
                  {isFamilyEducation ? <FamilyInfoEditor enrollment={enrollment} memberName={memberName} /> : null}
                  <div className={styles.roomGrid}>
                    <section aria-label="강의">
                      <Link href={roomHref + (next ? "&lesson=" + encodeURIComponent(next.id) : "")} className={room === mainRoom ? styles.yellowButton : styles.outlineButton}>
                        {completed || !next ? "강의 다시 보기" : `${next.number}강 ${next.rate > 0 || doneCount > 0 ? "이어서 듣기" : "듣기"}`}
                      </Link>
                      <h3 className={styles.section}>강의 목록</h3>
                      <ul className={styles.rows}>
                        {lessons.map((lesson) => {
                          const text = <><span>{lesson.number}강. {lesson.title}</span><span className={styles.state} data-done={lesson.done}>{!ready ? "" : lesson.done ? "✓ 다 들었어요" : lesson.rate > 0 ? `${lesson.rate}% 들었어요` : lesson.open ? "아직 안 들었어요" : "앞 강의 먼저"}</span></>;
                          return <li key={lesson.id}>{lesson.open ? <Link className={styles.row} href={roomHref + "&lesson=" + encodeURIComponent(lesson.id)}>{text}</Link> : <div className={styles.row}>{text}</div>}</li>;
                        })}
                      </ul>
                    </section>
                    <section aria-label="내 서류" id={"documents-" + room.courseId}>
                      <h3>내 서류</h3>
                      <p className={styles.small}>계획서와 서약서 등 직접 쓰는 서류는 결제 후 바로 쓰고 뽑을 수 있습니다. 수료증은 강의를 모두 들으면 나옵니다.</p>
                      <ul className={styles.rows}>
                        {documents.map((document) => {
                          const certificateId = document.certificate ? uid + "_" + document.certificate.courseId + (document.certificate.documentType === "completion" ? "" : "_" + document.certificate.documentType) : "";
                          const issued = Boolean(certificateId && certificates.some((certificate) => certificate.id === certificateId));
                          if (issued) shownCertificateIds.add(certificateId);
                          const locked = document.certificate && !issued ? lock : null;
                          return (
                            <li key={document.key}>
                              <div className={styles.row}>
                                <span>{document.title}</span>
                                {document.certificate && !ready ? <span className={styles.state}>확인 중</span>
                                  : locked ? <span className={styles.state}>{locked}</span>
                                    : <Link href={document.href} className={styles.rowButton} aria-label={document.title + (document.certificate ? " 인쇄하기" : " 쓰기")}>{document.certificate ? "인쇄하기" : "쓰기"}</Link>}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  </div>
                </>
              )}
            </article>
          );
        }) : null}

        {!loading && !error && counselingEnrollment ? (
          <section id="counseling-status" className={styles.card}>
            <h2>심리상담</h2>
            <p className={styles.lead}>
              {counselingNotRequested
                ? "심리상담 신청이 아직 완료되지 않았습니다. 글로 하는 상담과 전화 상담 중에서 고르면 됩니다."
                : "지금 상태: " + (COUNSELING_STATUS[counselingStatus || ""] || counselingStatus)}
            </p>
            <p className={styles.small}>상담의견서와 기관탄원서는 상담과 검토가 끝난 뒤에 나옵니다.</p>
            <div className={styles.buttonPair}>
              <Link href="/counseling" className={styles.blueButton}>{counselingNotRequested ? "심리상담 신청하기 →" : "상담 진행 상태 보기"}</Link>
            </div>
          </section>
        ) : null}

        {!loading && !error && counselingEnrollment && dailyReflectionEligible ? (
          <section className={styles.card}>
            <h2>재범방지 실천·성찰 일일기록</h2>
            <p className={styles.lead}>겪은 일과 위험했던 순간, 다음에 할 일을 날마다 적습니다. 보관 기간이 끝나기 전에 필요한 기록을 PDF로 저장해 주세요.</p>
            <div className={styles.buttonPair}><Link href="/dashboard/daily-reflection" className={styles.blueButton}>일일기록 쓰기</Link></div>
          </section>
        ) : null}

        {!loading && !error && certificates.some((certificate) => !shownCertificateIds.has(certificate.id)) ? (
          <section className={styles.card}>
            <h2>이미 나온 다른 서류</h2>
            <ul className={styles.rows}>
              {certificates.filter((certificate) => !shownCertificateIds.has(certificate.id)).map((certificate) => (
                <li key={certificate.id}>
                  <div className={styles.row}>
                    <span>
                      {(certificate.documentType !== "completion" && documentLabels[certificate.documentType || ""]) || String(normalizeCourseDisplayText(certificate.courseTitle || "교육")) + " 수료증"}
                      <span className={styles.choiceNote}>발급번호 {formatCertificateNoForDisplay(certificate.certificateNo || certificate.issueNumber || "확인 중")}</span>
                    </span>
                    <Link href={`/certificate?certificateId=${encodeURIComponent(certificate.id)}&courseId=${encodeURIComponent(certificate.courseId || defaultCourse.id)}&documentType=${encodeURIComponent(certificate.documentType || "completion")}`} className={styles.rowButton}>인쇄하기</Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {!loading && !error && displayEnrollments.some(isEnrollmentActive) ? <p className={styles.hint}><Link href="/courses/" className={styles.link}>다른 교육 신청하기</Link></p> : null}
      </div>
    </main>
  );
}
