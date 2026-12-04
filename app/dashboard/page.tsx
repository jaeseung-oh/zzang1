"use client";

import Link from "next/link";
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
import { useEffect, useMemo, useState } from "react";
import {
  DUI_CBT_ADVANCED_COURSE_ID,
  allCourseCatalog,
  defaultCourse,
  getCourseApplyHref,
  getCourseDefinition,
  getCourseModules,
} from "@/lib/course/catalog";
import { getFirebaseServices } from "@/lib/firebase/client";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { buttonClass } from "@/app/components/ui/button-styles";
import {
  getVerifiedActiveUserEnrollments,
  isEnrollmentActive,
  resolveCourseId,
  type EnrollmentRecord,
} from "@/lib/course/enrollment-service";
import { isSuperAdmin } from "@/lib/auth/auth-role-service";
import {
  getPreventionDocumentsForCourse,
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
  totalModuleCount?: number;
  moduleProgress?: Record<string, ModuleProgressState>;
  isCompleted: boolean;
  updatedAt?: { seconds: number };
};

type CertificateRecord = {
  id: string;
  documentType?: string;
  issueNumber?: string;
  certificateNo?: string;
  courseTitle?: string;
  issuedAt?: { seconds: number };
  certificateIssuedAt?: { seconds: number };
};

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

function formatKrw(value: unknown) {
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) && amount > 0
    ? amount.toLocaleString("ko-KR") + "원"
    : "-";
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
  tone: "certificate" | "material" | "advanced";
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
  allowCompletionCertificate = true,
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
      tone: documentType === "completion" ? "certificate" : "advanced",
    });
  };

  certificateDocuments.forEach((document) => {
    if (document.type !== "course-certificate" || allowCompletionCertificate)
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
      tone: "advanced",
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
        tone: document.advancedOnly ? "advanced" : "material",
      });
    });
  }

  const familyPlanId = String(enrollment.planId || "");
  const isFamilyPractice =
    isFamilyCourse &&
    (familyPlanId === "family-practice" ||
      familyPlanId === "family-counseling" ||
      familyPlanId === "included-family-course");
  if (isFamilyCourse && allowCompletionCertificate) {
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
      tone: "advanced",
    });
  }

  return Array.from(actions.values());
}

function documentActionClass(tone: DashboardDocumentAction["tone"]) {
  if (tone === "advanced")
    return "border-[#d3b271] bg-[#fffaf0] text-[#5f4514]";
  if (tone === "material")
    return "border-emerald-200 bg-emerald-50 text-emerald-950";
  return "border-slate-200 bg-white text-slate-950";
}

function getCourseRoomButtonLabel(progressRate: number, completed: boolean) {
  if (completed) return "다시보기";
  if (progressRate > 0) return "이어보기";
  return "수강 시작";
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

function getPrimaryDashboardEnrollment(enrollments: EnrollmentListItem[]) {
  return (
    enrollments.filter(isEnrollmentActive).sort((a, b) => {
      const priority =
        getDashboardEnrollmentPriority(a) - getDashboardEnrollmentPriority(b);
      if (priority !== 0) return priority;
      return (
        (toDate(b.purchasedAt || b.createdAt)?.getTime() || 0) -
        (toDate(a.purchasedAt || a.createdAt)?.getTime() || 0)
      );
    })[0] || null
  );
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
  completion: "음주운전 재범방지교육 수료증",
  "cbt-completion": "인지행동기반 재발방지교육 이수증",
  "cbt-detail": "재범방지 교육 이수 상세 내역서",
};

function formatTimestamp(timestamp?: { seconds: number }) {
  if (!timestamp?.seconds) {
    return "기록 대기 중";
  }

  return new Date(timestamp.seconds * 1000).toLocaleString("ko-KR");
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

function formatDurationOrPending(seconds?: number | null) {
  if (!seconds || seconds <= 0) {
    return "영상 로딩 후 표시";
  }

  return formatDuration(seconds);
}

function formatProgressTime(currentSeconds: number, durationSeconds: number) {
  return (
    formatDuration(currentSeconds) +
    " / " +
    formatDurationOrPending(durationSeconds)
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<ProgressRecord | null>(null);
  const [progressRows, setProgressRows] = useState<ProgressRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentListItem[]>([]);
  const [memberName, setMemberName] = useState("");
  const [hasActiveEnrollment, setHasActiveEnrollment] = useState(false);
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
        const activeEnrollment = enrollments.some(isEnrollmentActive);

        if (cancelled) {
          return;
        }

        setAdminPreview(isAdmin);
        setMemberName(String(user.displayName || "").trim());
        setHasActiveEnrollment(activeEnrollment);
        setEnrollments(enrollments as EnrollmentListItem[]);
        setLoading(false);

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

        const targetCourseIds = new Set(
          enrollments.map(getEnrollmentCertificateCourseId),
        );
        const [
          progressSnapshotResult,
          certificatesByUidResult,
          certificatesByUserIdResult,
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
          getDocs(
            query(collection(db, "certificates"), where("uid", "==", user.uid)),
          ).catch((error) => {
            logFirestoreFailure("getDocs", "certificates?uid=<uid>", error);
            return null;
          }),
          getDocs(
            query(
              collection(db, "certificates"),
              where("userId", "==", user.uid),
            ),
          ).catch((error) => {
            logFirestoreFailure("getDocs", "certificates?userId=<uid>", error);
            return null;
          }),
        ]);

        const newProgressRows: ProgressRecord[] = [];
        const newCertificates: CertificateRecord[] = [];
        const certificateIds = new Set<string>();

        if (
          progressSnapshotResult.status === "fulfilled" &&
          progressSnapshotResult.value
        ) {
          progressSnapshotResult.value.docs.forEach((doc) => {
            const row = doc.data() as ProgressRecord;
            if (targetCourseIds.has(row.courseId)) newProgressRows.push(row);
          });
        }

        [certificatesByUidResult, certificatesByUserIdResult].forEach(
          (result) => {
            if (result.status !== "fulfilled" || !result.value) return;
            result.value.docs.forEach((doc) => {
              if (certificateIds.has(doc.id)) return;
              const row = {
                id: doc.id,
                ...(doc.data() as Omit<CertificateRecord, "id">),
              };
              const courseId = String(
                (row as CertificateRecord & { courseId?: string }).courseId ||
                  "",
              );
              if (!courseId || targetCourseIds.has(courseId)) {
                certificateIds.add(doc.id);
                newCertificates.push(row);
              }
            });
          },
        );

        setProgressRows((current) => [...current, ...newProgressRows]);
        setCertificates((current) => [...current, ...newCertificates]);
        setProgress(newProgressRows[0] || null);
      } catch (loadError) {
        console.error(loadError);
        if (!cancelled) {
          const message = loadError instanceof Error ? loadError.message : "";
          if (message === "AUTH_LOGIN_REQUIRED") {
            router.replace("/login?next=/dashboard");
            setError("로그인한 회원만 내 수강현황을 확인할 수 있습니다.");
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
      const aPackage = String(a.includedByProductId || "");
      const bPackage = String(b.includedByProductId || "");
      if (aPackage && bPackage && aPackage !== bPackage)
        return aPackage.localeCompare(bPackage);
      if (aPackage !== bPackage) return aPackage ? -1 : 1;
      return (
        getDashboardEnrollmentPriority(a) - getDashboardEnrollmentPriority(b)
      );
    });
  const primaryEnrollment = getPrimaryDashboardEnrollment(displayEnrollments);
  const counselingEnrollment = enrollments.find(
    (enrollment) =>
      isEnrollmentActive(enrollment) &&
      [
        enrollment.productId,
        enrollment.includedByProductId,
        enrollment.includedWithProductId,
      ].some((id) => isCounselingProductId(String(id || ""))),
  );
  const primaryCourseId = primaryEnrollment
    ? getCourseRoomCourseId(primaryEnrollment)
    : defaultCourse.id;
  const primaryCertificateCourseId = primaryEnrollment
    ? getEnrollmentCertificateCourseId(primaryEnrollment)
    : defaultCourse.id;
  const primaryCourseTitle = getEnrollmentDisplayTitle(primaryEnrollment);
  const primaryCourseModules = getCourseModules(primaryCourseId);
  const primaryCourseRoomHref = loading
    ? "#"
    : "/course-room/?v=202607181430&courseId=" +
      encodeURIComponent(primaryCourseId);
  const selectedProgress =
    progressRows.find((row) =>
      [
        primaryCourseId,
        primaryEnrollment?.courseId,
        primaryCertificateCourseId,
      ].includes(row.courseId),
    ) ||
    (progress &&
    [
      primaryCourseId,
      primaryEnrollment?.courseId,
      primaryCertificateCourseId,
    ].includes(progress.courseId)
      ? progress
      : null);

  const progressSummary = useMemo(() => {
    const durationSeconds = Math.max(selectedProgress?.durationSeconds ?? 0, 0);
    const watchedSeconds = Math.min(
      selectedProgress?.watchedSeconds ?? 0,
      durationSeconds,
    );
    const remainingSeconds =
      durationSeconds > 0
        ? Math.max(
            selectedProgress?.remainingSeconds ??
              durationSeconds - watchedSeconds,
            0,
          )
        : 0;
    const fallbackCompletionRate = primaryEnrollment?.progress ?? 0;
    const completionRate =
      selectedProgress?.completionRate ??
      (durationSeconds > 0
        ? Math.floor((watchedSeconds / durationSeconds) * 100)
        : fallbackCompletionRate);
    const completedModuleCount =
      selectedProgress?.completedModuleCount ??
      primaryEnrollment?.completedLessons ??
      Object.values(selectedProgress?.moduleProgress ?? {}).filter(
        (item) => item.isCompleted,
      ).length;
    const totalModuleCount =
      selectedProgress?.totalModuleCount ??
      primaryEnrollment?.totalLessons ??
      primaryCourseModules.length;
    const moduleEntries = primaryCourseModules.map((module, index) => ({
      module,
      index,
      item: selectedProgress?.moduleProgress?.[module.id],
    }));
    const lastWatched = moduleEntries
      .filter(
        (entry) =>
          (entry.item?.lastPlaybackPositionSeconds ??
            entry.item?.watchedSeconds ??
            0) > 0,
      )
      .sort(
        (a, b) =>
          (b.item?.lastPlaybackPositionSeconds ?? b.item?.watchedSeconds ?? 0) -
          (a.item?.lastPlaybackPositionSeconds ?? a.item?.watchedSeconds ?? 0),
      )[0];
    const isCompleted = Boolean(
      selectedProgress?.isCompleted || completionRate >= 100,
    );
    const statusLabel = isCompleted
      ? "전체 수료 완료"
      : completionRate >= 80
        ? "곧 전체 수료"
        : "수강 진행 중";

    return {
      durationSeconds,
      watchedSeconds,
      remainingSeconds,
      completionRate,
      completedModuleCount,
      totalModuleCount,
      statusLabel,
      isCompleted,
      moduleProgress: selectedProgress?.moduleProgress ?? {},
      lastLessonLabel: lastWatched
        ? String(lastWatched.index + 1) +
          "강 " +
          lastWatched.module.title.replace(/^\d+강\.\s*/, "")
        : "시청 기록 없음",
      lastLessonTime:
        lastWatched?.item?.lastPlaybackPositionSeconds ??
        lastWatched?.item?.watchedSeconds ??
        0,
      certificateAvailable: isCompleted,
    };
  }, [selectedProgress, primaryEnrollment, primaryCourseModules]);

  const advancedEnrollmentRecord = displayEnrollments.find(
    (enrollment) =>
      isEnrollmentActive(enrollment) &&
      isAdvancedEquivalentEnrollment(enrollment),
  );
  const documentsUnlocked =
    adminPreview ||
    displayEnrollments.some((enrollment) => isEnrollmentActive(enrollment));
  const hasAdvancedCertificateAccess = Boolean(
    advancedEnrollmentRecord || adminPreview,
  );
  const advancedCertificateCourseId = advancedEnrollmentRecord ? getEnrollmentCertificateCourseId(advancedEnrollmentRecord) : DUI_CBT_ADVANCED_COURSE_ID;
  const advancedCbtDocumentCourseId = advancedCertificateCourseId === defaultCourse.id ? DUI_CBT_ADVANCED_COURSE_ID : advancedCertificateCourseId;
  const advancedBaseCertificateCourseId =
    advancedCbtDocumentCourseId === DUI_CBT_ADVANCED_COURSE_ID
      ? defaultCourse.id
      : advancedCertificateCourseId;
  const showLegalComplianceCertificateLink =
    !advancedCertificateCourseId.includes("legal-compliance-awareness");
  const documentFormEnrollments = displayEnrollments.filter((enrollment) => {
    const courseId = String(
      enrollment.courseId || enrollment.canonicalCourseId || "",
    );
    return (
      isEnrollmentActive(enrollment) &&
      !courseId.startsWith("family-") &&
      isPreventionDocumentsEnrollment(enrollment)
    );
  });
  const hasDocumentFormsAccess =
    adminPreview || documentFormEnrollments.length > 0;
  const primaryDocumentCourseId =
    documentFormEnrollments[0]?.courseId || defaultCourse.id;
  const primaryDocuments = documentFormEnrollments[0]
    ? getPreventionDocumentsForEnrollment(documentFormEnrollments[0])
    : getPreventionDocumentsForCourse(primaryDocumentCourseId);
  const primaryDocumentHref = primaryDocuments[0]
    ? "/prevention-documents?type=" +
      encodeURIComponent(primaryDocuments[0].id) +
      "&courseId=" +
      encodeURIComponent(primaryDocumentCourseId)
    : "/prevention-documents";
  const dashboardDocumentEntries = (
    documentFormEnrollments.length
      ? documentFormEnrollments
      : [
          {
            courseId: defaultCourse.id,
            courseTitle: defaultCourse.title,
          } as EnrollmentRecord,
        ]
  ).flatMap((enrollment) =>
    getPreventionDocumentsForEnrollment(enrollment).map((document) => ({
      document,
      enrollment,
    })),
  );

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(211,173,98,0.14),transparent_22%),linear-gradient(180deg,#09111d_0%,#0d1728_32%,#eef3f8_32%,#f4f7fb_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl rounded-[1.5rem] border border-[#d7deea] bg-white p-4 shadow-[0_30px_80px_rgba(15,23,42,0.14)] sm:rounded-[2rem] sm:p-6 lg:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#9b7a38]">
              My Course
            </p>
            <h1 className="mt-4 break-keep text-3xl font-semibold tracking-[-0.03em] text-[#0f172a] sm:text-5xl sm:tracking-[-0.04em]">
              내 수강현황과 발급 문서 확인
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-8 text-slate-600">
              강의별 진도, 누적 수강 시간, 남은 시간, 발급 문서를 한 곳에서
              확인합니다.
            </p>
            <p className="mt-4 max-w-4xl rounded-2xl border-4 border-amber-400 bg-amber-100 px-5 py-4 text-base font-black leading-8 text-amber-950 shadow-[0_16px_36px_rgba(245,158,11,0.22)] sm:text-lg sm:leading-9">
              수강목록이 모두 표시될 때까지 잠시만 기다려주시기 바랍니다.
            </p>
            <p className="mt-3 max-w-4xl break-words rounded-xl border-2 border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-bold leading-6 text-rose-900 sm:rounded-2xl sm:px-5 sm:py-4 sm:text-sm sm:leading-7">
              출력서류에 생년월일이 미표시되는 경우 마이페이지-회원정보 변경에서
              생년월일을 입력하여 주시기 바랍니다.
            </p>
          </div>
          <div className="w-full lg:w-auto">
            <Link
              href="/login"
              style={{
                backgroundColor: "#10213f",
                color: "#ffffff",
                border: "2px solid #10213f",
                fontWeight: 900,
                boxShadow: "0 14px 28px rgba(16, 33, 63, 0.24)",
              }}
              className={buttonClass(
                "primary",
                "md",
                "w-full rounded-2xl px-6 font-black !text-white hover:!text-white",
              )}
            >
              회원정보 변경
            </Link>
          </div>
        </div>
        <section
          aria-label="대시보드 빠른 실행"
          className="sticky top-[72px] z-30 mt-6 rounded-2xl border-4 border-[#111827] bg-white p-4 text-slate-950 shadow-[0_28px_70px_rgba(15,23,42,0.34)] sm:p-5"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#10213f]">
                Dashboard Quick Actions
              </p>
              <h2 className="mt-1 text-2xl font-black leading-tight text-slate-950 sm:text-3xl">
                강의 목록과 서류 인쇄를 여기서 바로 실행하세요
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:min-w-[560px]">
              <Link
                href={primaryCourseRoomHref}
                className="group flex min-h-20 items-center gap-4 rounded-2xl border-4 border-[#10213f] bg-[#10213f] px-5 py-4 text-left !text-white shadow-[0_18px_36px_rgba(16,33,63,0.28)] transition hover:-translate-y-0.5 hover:bg-[#173968] hover:!text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-base font-black text-[#10213f]">
                  01
                </span>
                <span className="min-w-0">
                  <span className="block text-xl font-black leading-tight !text-white">
                    강의 목록 보기
                  </span>
                  <span className="mt-1 block text-sm font-bold !text-white/80">
                    {loading ? "수강권 확인 후 이동" : "수강실로 이동"}
                  </span>
                </span>
              </Link>
              {documentsUnlocked && hasDocumentFormsAccess ? (
                <Link
                  href={primaryDocumentHref}
                  className="group flex min-h-20 items-center gap-4 rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-5 py-4 text-left text-[#111827] shadow-[0_18px_36px_rgba(255,221,0,0.36)] transition hover:-translate-y-0.5 hover:bg-[#ffd000] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fff2a8]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#111827] text-base font-black text-[#ffdd00]">
                    02
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xl font-black leading-tight">
                      서류 인쇄하기
                    </span>
                    <span className="mt-1 block text-sm font-bold text-slate-800">
                      재발방지 작성자료 열기
                    </span>
                  </span>
                </Link>
              ) : (
                <div className="flex min-h-20 items-center gap-4 rounded-2xl border-2 border-slate-300 bg-slate-100 px-5 py-4 text-left text-slate-500">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-300 text-base font-black text-slate-600">
                    02
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xl font-black leading-tight">
                      서류 인쇄
                    </span>
                    <span className="mt-1 block text-sm font-bold">
                      해당 과정 수강권 결제 후 이용할 수 있습니다.
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>

        {loading ? (
          <section className="mt-8 rounded-[1.5rem] border-4 border-amber-400 bg-amber-100 p-6 text-center shadow-[0_18px_44px_rgba(245,158,11,0.24)]">
            <p className="text-2xl font-black leading-8 text-amber-950 sm:text-3xl">
              수강현황을 불러오는 중입니다.
            </p>
            <p className="mt-3 text-base font-bold leading-7 text-amber-900">
              심화이수과정 수강권 확인이 끝날 때까지 강의 목록 버튼을 누르지
              말고 잠시만 기다려 주세요.
            </p>
          </section>
        ) : null}
        {error ? <p className="mt-8 text-sm text-[#f2a39b]">{error}</p> : null}

        {!loading && !error && adminPreview ? (
          <p className="mt-6 rounded-[1.25rem] border border-indigo-200 bg-indigo-50 px-5 py-4 text-sm font-semibold text-indigo-900">
            관리자 계정으로 접속 중입니다. 전체 과정을 확인할 수 있습니다.
          </p>
        ) : null}

        {!loading && !error ? (
          <section id="counseling-status" className="mt-8 scroll-mt-24 rounded-[1.5rem] border-2 border-[#173968] bg-blue-50 p-5 sm:p-6">
            <p className="text-sm font-black text-[#173968]">
              심리상담 종합과정
            </p>
            <h2 className="mt-1 text-2xl font-black text-slate-950">
              심리상담 요청
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              심리상담 종합과정에 포함된 상담을 요청할 수 있습니다.
            </p>
            {counselingEnrollment ? (
              counselingStatus === "method_required" ||
              counselingStatus === "written_draft" ||
              counselingStatus === null ? (
                <p className="mt-3 rounded-xl border border-amber-300 bg-amber-100 p-4 text-sm font-black leading-6 text-amber-950">
                  심리상담 신청이 아직 완료되지 않았습니다. 서면 또는 유선상담 중
                  원하는 방식을 선택해 신청을 완료해 주세요.
                </p>
              ) : (
                <p className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm font-black leading-6 text-blue-950">
                  현재 상담 진행상태: {({ submitted: "상담 신청 완료", reviewing: "상담사 검토 중", followup_requested: "추가 상담 필요", followup_answered: "추가 답변 완료", phone_scheduling: "유선상담 일정 조율 중", phone_confirmation: "유선 확인 필요", completed: "상담 진행 완료", documents_preparing: "상담문서 작성 중", documents_emailed: "상담문서 제공 완료" } as Record<string, string>)[counselingStatus] || counselingStatus}
                </p>
              )
            ) : null}
            {counselingEnrollment ? (
              <Link
                href="/counseling"
                className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-[#173968] px-5 font-black text-white"
              >
                {counselingStatus === "method_required" || counselingStatus === "written_draft" || counselingStatus === null ? "심리상담 신청하기 →" : "심리상담 요청 및 현황"}
              </Link>
            ) : (
              <p className="mt-4 rounded-xl bg-white p-4 text-sm font-bold text-slate-600">
                대상 과정의 유효한 수강권이 있을 때 이용할 수 있습니다.
              </p>
            )}
          </section>
        ) : null}

        {!loading && !error && counselingEnrollment && dailyReflectionEligible ? (
          <section className="mt-8 rounded-[1.5rem] border-2 border-[#D4B174] bg-[#FFF9EC] p-5 sm:p-6">
            <p className="text-sm font-black text-[#7A5A24]">심리상담 종합과정 전용</p>
            <h2 className="mt-1 text-2xl font-black text-slate-950">재범방지 실천·성찰 일일기록</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-700">실제 경험과 위험요인, 예방행동, 성찰 및 다음 실천계획을 직접 기록합니다. 기록은 언제든 추가할 수 있고, 각 기록은 최초 저장일부터 3년간 보관됩니다.</p>
            <p className="mt-2 text-sm font-bold text-rose-700">보관기간이 끝나기 전에 필요한 기록을 PDF로 저장해 주세요.</p>
            <Link href="/dashboard/daily-reflection" className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-[#173968] px-5 font-black text-white">재범방지 실천·성찰 일일기록 작성 →</Link>
          </section>
        ) : null}

        {!loading && !error ? (
          <section className="mt-8 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#274690]">
                  내 수강권
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-950">
                  수강권 목록
                </h2>
              </div>
              <Link
                href="/courses/apply/"
                style={{
                  backgroundColor: "#10213f",
                  color: "#ffffff",
                  border: "2px solid #10213f",
                  boxShadow: "0 10px 24px rgba(16,33,63,0.24)",
                }}
                className={buttonClass(
                  "primary",
                  "sm",
                  "rounded-full px-5 font-black",
                )}
              >
                강의 구매하러 가기
              </Link>
            </div>
            {adminPreview ? (
              <p className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm font-semibold text-indigo-900">
                관리자 계정은 모든 강의 접근이 가능합니다.
              </p>
            ) : null}
            {!adminPreview && enrollments.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-700">
                <p className="font-semibold text-slate-950">
                  현재 이용 가능한 수강권이 없습니다.
                </p>
                <Link
                  href="/courses/apply/"
                  style={{
                    backgroundColor: "#10213f",
                    color: "#ffffff",
                    border: "2px solid #10213f",
                    boxShadow: "0 10px 24px rgba(16,33,63,0.24)",
                  }}
                  className={buttonClass(
                    "primary",
                    "sm",
                    "mt-4 rounded-full px-5 font-black",
                  )}
                >
                  강의 구매하러 가기
                </Link>
              </div>
            ) : null}
            {displayEnrollments.length ? (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {displayEnrollments.map((enrollment) => {
                  const active = isEnrollmentActive(enrollment);
                  const course = getEnrollmentCourseDefinition(enrollment);
                  const isFamilyEducation = Boolean(
                    course?.categoryId?.startsWith("family-") ||
                      String(enrollment.courseId || "").startsWith("family-"),
                  );
                  const enrollmentCourseId = getCourseRoomCourseId(enrollment);
                  const enrollmentProgress = progressRows.find(
                    (row) =>
                      row.courseId === enrollmentCourseId ||
                      row.courseId === enrollment.courseId ||
                      row.courseId === enrollment.canonicalCourseId,
                  );
                  const progressRate = Math.max(
                    enrollment.progress ?? 0,
                    enrollmentProgress?.completionRate ?? 0,
                    enrollment.courseId === defaultCourse.id
                      ? progressSummary.completionRate
                      : 0,
                  );
                  const completed =
                    progressRate >= 100 ||
                    Boolean(enrollmentProgress?.isCompleted) ||
                    (enrollment.courseId === defaultCourse.id &&
                      progressSummary.isCompleted);
                  const familyPlanId = String(enrollment.planId || "");
                  const familyProductId = String(enrollment.productId || "");
                  const isDirectFamilyCertificatePlan = isFamilyEducation && (familyPlanId === "family-basic" || familyPlanId === "family-practice" || familyProductId.endsWith("-basic") || familyProductId.endsWith("-practice"));
                  const includedByProductId = String(
                    enrollment.includedByProductId || "",
                  );
                  return (
                    <article
                      key={
                        (enrollment.id || enrollment.courseId) +
                        (enrollment.paymentId || enrollment.orderId || "")
                      }
                      className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p
                            className={`mb-1 text-xs font-black ${isFamilyEducation ? "text-[#2457C5]" : "text-slate-500"}`}
                          >
                            {isFamilyEducation ? "가족교육" : "나의 교육"}
                          </p>
                          <p className="font-bold text-slate-950">
                            {String(
                              getEnrollmentDisplayTitle(enrollment),
                            )}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {includedByProductId
                              ? "종합과정 포함 강의"
                              : enrollment.productId === "basic"
                                ? "기본형 수강권"
                                : enrollment.productTitle ||
                                  enrollment.productId ||
                                  "수강권"}
                          </p>
                        </div>
                        <span
                          className={
                            active
                              ? "rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700"
                              : "rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-600"
                          }
                        >
                          {getEnrollmentStatusLabel(enrollment)}
                        </span>
                      </div>
                      {isFamilyEducation ? (
                        <FamilyInfoEditor
                          enrollment={enrollment}
                          memberName={memberName}
                        />
                      ) : null}
                      {(() => {
                        const modules = getCourseModules(
                          getCourseRoomCourseId(enrollment),
                        );
                        const documentActions = active
                          ? getEnrollmentDocumentActions(
                              enrollment,
                              !isFamilyEducation || completed || isDirectFamilyCertificatePlan,
                            )
                          : [];
                        return (
                          <div className="mt-4 space-y-4">
                            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                              <p className="text-xs font-bold text-slate-600">
                                수강 가능한 강의
                              </p>
                              <ol className="mt-2 space-y-1 text-xs font-semibold text-slate-800">
                                {modules.map((module, index) => (
                                  <li key={module.id}>
                                    {index + 1}.{" "}
                                    {module.title.replace(/^\d+강\.\s*/, "")}
                                  </li>
                                ))}
                              </ol>
                            </div>
                            {documentActions.length ? (
                              <div className="rounded-xl border border-[#d7deea] bg-[#f8fafc] p-3">
                                <div className="flex items-center justify-between gap-3">
                                  <p className="text-sm font-black text-slate-950">
                                    서류 출력 및 저장
                                  </p>
                                  <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-slate-500">
                                    {documentActions.length}종
                                  </span>
                                </div>
                                <div className="mt-3 grid gap-2">
                                  {documentActions.map((document) => (
                                    <div
                                      key={document.key}
                                      className={
                                        "rounded-xl border p-3 " +
                                        documentActionClass(document.tone)
                                      }
                                    >
                                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0">
                                          <p className="break-keep text-sm font-black">
                                            {document.title}
                                          </p>
                                          <p className="mt-1 text-xs font-semibold opacity-75">
                                            {document.description}
                                          </p>
                                        </div>
                                        <div className="grid grid-cols-3 gap-1.5 sm:w-[210px]">
                                          <Link
                                            href={document.href}
                                            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-2 text-xs font-black text-slate-900 shadow-sm"
                                          >
                                            열기
                                          </Link>
                                          <Link
                                            href={document.pdfHref}
                                            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#10213f] bg-[#10213f] px-2 text-xs font-black !text-white shadow-sm"
                                          >
                                            PDF
                                          </Link>
                                          <Link
                                            href={document.printHref}
                                            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-400 bg-white px-2 text-xs font-black text-slate-900 shadow-sm"
                                          >
                                            인쇄
                                          </Link>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : null}
                          </div>
                        );
                      })()}
                      <dl className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
                        <div>
                          <dt className="font-semibold text-slate-500">
                            결제금액
                          </dt>
                          <dd className="mt-1 text-slate-900">
                            {formatKrw(enrollment.amount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-slate-500">
                            진행률
                          </dt>
                          <dd className="mt-1 text-slate-900">
                            {Math.floor(progressRate)}%
                          </dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-slate-500">
                            수강 시작
                          </dt>
                          <dd className="mt-1 text-slate-900">
                            {formatDateOnly(
                              enrollment.purchasedAt || enrollment.createdAt,
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-slate-500">
                            수강 만료
                          </dt>
                          <dd className="mt-1 text-slate-900">
                            {formatDateOnly(enrollment.expiresAt)}
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        {active ? (
                          <Link
                            href={
                              "/course-room/?v=202607181430&courseId=" +
                              encodeURIComponent(
                                getCourseRoomCourseId(enrollment),
                              )
                            }
                            className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl border-4 border-[#10213f] bg-[#10213f] px-6 py-4 text-base font-black !text-white shadow-[0_18px_38px_rgba(16,33,63,0.28)] transition hover:-translate-y-0.5 hover:bg-[#173968] hover:!text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 sm:w-auto"
                          >
                            {getCourseRoomButtonLabel(progressRate, completed)}
                          </Link>
                        ) : (
                          <Link
                            href={getCourseApplyHref(enrollment.courseId)}
                            className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-6 py-4 text-base font-black text-[#111827] shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fff2a8] sm:w-auto"
                          >
                            다시 구매하기
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : null}
          </section>
        ) : null}

        {!loading && !error && !hasActiveEnrollment ? (
          <section className="mt-8 rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-6 text-sm leading-7 text-slate-700">
            <p className="font-semibold text-slate-950">
              아직 수강 중인 교육이 없습니다.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/courses/apply/"
                style={{
                  backgroundColor: "#10213f",
                  color: "#ffffff",
                  border: "2px solid #10213f",
                  boxShadow: "0 10px 24px rgba(16,33,63,0.24)",
                }}
                className={buttonClass(
                  "primary",
                  "sm",
                  "rounded-full px-5 font-black",
                )}
              >
                교육 신청하기
              </Link>
              <Link
                href="/courses/dui-prevention"
                className={buttonClass(
                  "primary",
                  "sm",
                  "rounded-full !text-white hover:!text-white",
                )}
              >
                강의 구성 보기
              </Link>
            </div>
          </section>
        ) : null}

        {!loading && !error ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
            <section className="space-y-6">
              <div className="rounded-[1.75rem] border border-white/10 bg-[#0d1828] p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#f0cb85]">
                      현재 코스
                    </p>
                    <h2 className="mt-3 text-2xl font-semibold !text-white">
                      {primaryCourseTitle}
                    </h2>
                  </div>
                  <span className="rounded-full border border-[#d3ad62]/30 bg-[#d3ad62]/10 px-4 py-2 text-sm font-semibold text-[#f7dfab]">
                    {progressSummary.statusLabel}
                  </span>
                </div>

                <div className="mt-5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-3 rounded-full bg-gradient-to-r from-[#d3ad62] via-[#f0cb85] to-[#fff1ca]"
                    style={{ width: `${progressSummary.completionRate}%` }}
                  />
                </div>

                <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <p className="text-white/60">누적 수강률</p>
                    <p className="mt-2 text-white">
                      {progressSummary.completionRate}%
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <p className="text-white/60">누적 시청 시간</p>
                    <p className="mt-2 text-white">
                      {formatDuration(progressSummary.watchedSeconds)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <p className="text-white/60">남은 시간</p>
                    <p className="mt-2 text-white">
                      {progressSummary.durationSeconds > 0
                        ? formatDuration(progressSummary.remainingSeconds)
                        : "영상 로딩 후 표시"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <p className="text-white/60">완료 강의</p>
                    <p className="mt-2 text-white">
                      {progressSummary.completedModuleCount}/
                      {progressSummary.totalModuleCount}강
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <p className="text-white/60">전체 길이</p>
                    <p className="mt-2 text-white">
                      {formatDurationOrPending(progressSummary.durationSeconds)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <p className="text-white/60">완료 여부</p>
                    <p className="mt-2 text-white">
                      {progressSummary.isCompleted ? "완료" : "진행 중"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-7 text-white/75">
                  <p>
                    <span className="font-semibold text-white">
                      마지막 시청:
                    </span>{" "}
                    {progressSummary.lastLessonLabel}{" "}
                    {progressSummary.lastLessonTime > 0
                      ? formatDuration(progressSummary.lastLessonTime)
                      : ""}
                  </p>
                  <p className="mt-1">
                    마지막 저장 시각:{" "}
                    {formatTimestamp(selectedProgress?.updatedAt)}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                      href={primaryCourseRoomHref}
                      className="inline-flex min-h-14 items-center justify-center rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-6 py-4 text-base font-black !text-black shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] hover:!text-black"
                    >
                      이어보기
                    </Link>
                    <Link
                      href={primaryCourseRoomHref}
                      className="inline-flex min-h-14 items-center justify-center rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-6 py-4 text-base font-black !text-black shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] hover:!text-black"
                    >
                      강의 목록 보기
                    </Link>
                  </div>
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-[#111f33] p-6">
                <p className="text-sm font-semibold text-[#f0cb85]">
                  강의별 수강 현황
                </p>
                <div className="mt-4 space-y-3">
                  {primaryCourseModules.map((module, index) => {
                    const item = progressSummary.moduleProgress[module.id];
                    return (
                      <article
                        key={module.id}
                        className="rounded-2xl border border-white/10 bg-black/20 p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-semibold text-white">
                            {index + 1}강. {module.title}
                          </p>
                          <span className="text-xs text-white/55">
                            {item?.isCompleted
                              ? "완료"
                              : `${item?.completionRate ?? 0}%`}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-white/65">
                          {formatProgressTime(
                            item?.watchedSeconds ?? 0,
                            item?.durationSeconds ?? 0,
                          )}
                        </p>
                        <div className="mt-3 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-2 rounded-full bg-[#d3ad62]"
                            style={{ width: `${item?.completionRate ?? 0}%` }}
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="rounded-[1.75rem] border border-white/10 bg-[#0d1828] p-6">
              <div className="mb-6 rounded-2xl border-4 border-[#facc15] bg-white p-5 shadow-[0_22px_54px_rgba(250,204,21,0.26)]">
                <p className="text-xl font-black text-slate-950">
                  서류 인쇄하기
                </p>
                <p className="mt-1 text-sm leading-6 text-sky-900">
                  {documentsUnlocked && hasDocumentFormsAccess
                    ? "강의 수강 여부와 관계없이 과정별 작성자료를 출력할 수 있습니다. 본인 사건과 상황에 맞게 수정·작성하세요."
                    : "해당 과정 수강권 결제 후 제공서류를 출력할 수 있습니다."}
                </p>
                <div className="mt-4 grid gap-3">
                  {documentsUnlocked && hasDocumentFormsAccess ? (
                    dashboardDocumentEntries.map(({ document, enrollment }) => (
                      <Link
                        key={
                          (enrollment.courseId || defaultCourse.id) +
                          document.id
                        }
                        href={
                          "/prevention-documents?type=" +
                          encodeURIComponent(document.id) +
                          "&courseId=" +
                          encodeURIComponent(
                            getEnrollmentCertificateCourseId(enrollment),
                          )
                        }
                        className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-5 py-4 text-base font-black !text-black shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] hover:!text-black"
                      >
                        <span>
                          <span className="block text-xs font-bold text-slate-700">
                            {String(
                              normalizeCourseDisplayText(
                                enrollment.courseTitle || defaultCourse.title,
                              ),
                            )}
                          </span>
                          {document.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-amber-300 px-3 py-1.5 text-xs font-black text-slate-950">
                          작성자료 · 인쇄
                        </span>
                      </Link>
                    ))
                  ) : (
                    <div className="rounded-xl border border-slate-300 bg-slate-100 p-4 text-sm font-bold text-slate-600">
                      해당 과정의 작성자료와 수료서류를 즉시 출력하거나 PDF로 저장할 수
                      있습니다.
                    </div>
                  )}
                </div>
              </div>
              <p className="text-sm font-semibold !text-white">수료증</p>
              <h2 className="mt-3 text-3xl font-semibold !text-white">
                수강증/수료증 확인 및 온라인 인쇄
              </h2>
              <div className="mt-6 space-y-4">
                {hasAdvancedCertificateAccess ? (
                  <div className="rounded-[1.5rem] border border-amber-300 bg-amber-50 p-5 text-sm leading-7 text-amber-950 shadow-[0_18px_44px_rgba(245,158,11,0.16)]">
                    <p className="font-black">심화이수과정 이수 서류</p>
                    <p className="mt-2">
                      심화이수과정과 심리상담 종합과정 수강권은 기본 수료증,
                      인지행동기반 재발방지교육 이수증, 교육이수 상세내역서,
                      준법의식 교육 수료증을 함께 출력할 수 있으며 교육 소감문
                      작성자료와 반성문 자기점검 및 작성 참고자료를 이용할 수
                      있습니다.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Link
                        href={`/certificate?courseId=${encodeURIComponent(advancedBaseCertificateCourseId)}&documentType=completion`}
                        className="inline-flex min-h-14 items-center justify-center rounded-2xl border-4 border-[#111827] bg-white px-6 py-4 text-base font-black text-[#111827] shadow-[0_18px_38px_rgba(15,23,42,0.12)] transition hover:-translate-y-0.5 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-200"
                      >
                        기본 수료증 출력
                      </Link>
                      <Link
                        href={`/certificate?courseId=${encodeURIComponent(advancedCbtDocumentCourseId)}&documentType=cbt-completion`}
                        className="inline-flex min-h-14 items-center justify-center rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-6 py-4 text-base font-black !text-black shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] hover:!text-black focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fff2a8]"
                      >
                        심화이수 이수증 출력
                      </Link>
                      <Link
                        href={`/certificate?courseId=${encodeURIComponent(advancedCbtDocumentCourseId)}&documentType=cbt-detail`}
                        className="inline-flex min-h-14 items-center justify-center rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-6 py-4 text-base font-black !text-black shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] hover:!text-black focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fff2a8]"
                      >
                        교육이수 상세내역서 출력
                      </Link>
                      {showLegalComplianceCertificateLink ? (
                        <Link
                          href="/certificate?courseId=legal-compliance-awareness-basic&documentType=completion"
                          className="inline-flex min-h-14 items-center justify-center rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-6 py-4 text-base font-black !text-black shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] hover:!text-black focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fff2a8]"
                        >
                          준법의식 교육 수료증 출력
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                {certificates.length ? (
                  certificates.map((certificate) => (
                    <div
                      key={certificate.id}
                      className="rounded-[1.5rem] border border-white/10 bg-black/20 p-5 transition hover:bg-black/30"
                    >
                      <div>
                        <p className="text-lg font-semibold text-white">
                          {documentLabels[
                            certificate.documentType ?? "completion"
                          ] ??
                            String(
                              normalizeCourseDisplayText(
                                certificate.courseTitle ??
                                  "음주운전 재범방지교육 수료증",
                              ),
                            )}
                        </p>
                        <p className="mt-2 text-sm text-white/65">
                          발급번호{" "}
                          {formatCertificateNoForDisplay(
                            certificate.certificateNo ||
                              certificate.issueNumber ||
                              "확인 중",
                          )}
                        </p>
                        <p className="mt-1 text-sm text-white/50">
                          발급 시각{" "}
                          {formatTimestamp(
                            certificate.issuedAt ||
                              certificate.certificateIssuedAt,
                          )}
                        </p>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Link
                          href={`/certificate?certificateId=${encodeURIComponent(certificate.id)}`}
                          className="inline-flex min-h-14 items-center justify-center rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-6 py-4 text-base font-black !text-black shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] hover:!text-black focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fff2a8]"
                        >
                          서류 보기
                        </Link>
                        <Link
                          href={`/certificate?certificateId=${encodeURIComponent(certificate.id)}&print=1`}
                          className="inline-flex min-h-14 items-center justify-center rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-6 py-4 text-base font-black !text-black shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] hover:!text-black focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fff2a8]"
                        >
                          서류 인쇄하기
                        </Link>
                      </div>
                    </div>
                  ))
                ) : hasActiveEnrollment && documentsUnlocked ? (
                  <div className="rounded-[1.5rem] border border-emerald-300/30 bg-emerald-400/10 p-6 text-sm leading-7 text-emerald-50">
                    <p className="font-semibold text-white">
                      결제된 {primaryCourseTitle} 수강권이 확인되었습니다.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Link
                        href="/certificate"
                        className="inline-flex min-h-14 items-center justify-center rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-6 py-4 text-base font-black !text-black shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] hover:!text-black focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fff2a8]"
                      >
                        서류 보기
                      </Link>
                      <Link
                        href="/certificate?print=1"
                        className="inline-flex min-h-14 items-center justify-center rounded-2xl border-4 border-[#111827] bg-[#ffdd00] px-6 py-4 text-base font-black !text-black shadow-[0_18px_38px_rgba(255,221,0,0.34)] ring-2 ring-[#fff2a8] transition hover:-translate-y-0.5 hover:bg-[#ffd000] hover:!text-black focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fff2a8]"
                      >
                        바로 인쇄
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[1.5rem] border border-dashed border-white/15 bg-black/20 p-6 text-sm leading-7 text-white/65">
                    <p>
                      {hasActiveEnrollment
                        ? "결제된 수강권에 포함된 출력서류를 이용할 수 있습니다."
                        : "결제된 수강권이 확인되면 강의와 출력서류를 이용할 수 있습니다."}
                    </p>
                    <button
                      type="button"
                      disabled
                      className="mt-4 inline-flex min-h-10 cursor-not-allowed items-center justify-center rounded-full bg-slate-600 px-4 py-2 text-sm font-bold text-slate-200 opacity-70"
                    >
                      {hasActiveEnrollment
                        ? "출력서류 확인"
                        : "결제 확인 후 이용 가능"}
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </main>
  );
}
