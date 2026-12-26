/**
 * When a certificate opens. The server (worker.js, handleCertificateIssue) decides; this only shows the same answer.
 * Operator rule: certificates come after every lesson, for purchases from this time on. Earlier purchases keep the
 * rule they were sold under, and issued certificates always stay available.
 */
export const ALL_LESSONS_REQUIRED_FROM = Date.parse("2026-12-28T00:00:00+09:00");
const EARLIER_POLICY = "progress-60-v1";
const EARLIER_POLICY_RATE = 60;

/** Returns what the member still has to do, or null when the certificate can be printed. */
export function getCertificateLock(input: {
  purchasedAt: Date | null;
  completed: boolean;
  remainingLessons: number;
  progressRate: number;
  policy?: string | null;
}) {
  if (input.completed) return null;
  if (input.purchasedAt && input.purchasedAt.getTime() >= ALL_LESSONS_REQUIRED_FROM) return `${input.remainingLessons}강 남음`;
  if (input.policy === EARLIER_POLICY && input.progressRate < EARLIER_POLICY_RATE) return `${input.remainingLessons}강 남음`;
  return null;
}
