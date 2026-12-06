export type AttributionChannel =
  | "naver_ad"
  | "google_ad"
  | "naver_organic"
  | "google_organic"
  | "naver_blog"
  | "naver_cafe"
  | "kakaotalk"
  | "other_referral"
  | "direct"
  | "unknown";
export type AttributionGroup = "ad" | "organic" | "referral" | "direct" | "unknown";
export type AttributionBasis = "lastAd" | "first" | "recent";

export type AttributionTouch = {
  channel: AttributionChannel;
  reason?: string;
  at?: string;
  landingPage?: string | null;
  referrer?: string;
  referrerHost?: string;
  utm?: Partial<Record<"source" | "medium" | "campaign" | "term" | "content", string>>;
  clickIds?: string[];
  naverParams?: string[];
  naver?: Partial<Record<"keyword" | "query" | "campaign" | "adGroup" | "ad" | "media" | "tr", string>>;
  inApp?: "kakaotalk" | "naver";
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  legacy?: boolean;
};

export type AttributionState = {
  v?: number;
  first: AttributionTouch | null;
  last: AttributionTouch | null;
  lastAd: AttributionTouch | null;
  lastNonDirect: AttributionTouch | null;
  updatedAt: string | null;
};

export type PackedAttributionState = {
  v: number;
  updatedAt?: string | null;
  touches: AttributionTouch[];
  first?: number;
  last?: number;
  lastAd?: number;
  lastNonDirect?: number;
  truncated?: boolean;
};

export type AttributionSession = { startedAt?: string; lastSeenAt?: string; touchKey?: string };
export type AttributionConsent = { naverMeasurement: "granted" | "denied" | "unset" };
export type NoAdTouch = { channel: null };

export type PaymentAttributionView = {
  model: "v2" | "legacy" | "none";
  first: AttributionTouch | null;
  recent: AttributionTouch | null;
  lastAd: AttributionTouch | NoAdTouch | null;
  lastAdOrNonDirect: AttributionTouch | null;
  single?: AttributionTouch | null;
  consent: AttributionConsent | null;
  truncated?: boolean;
};

export type AttributionStat = { count: number; revenue: number };
export type AttributionSummary = {
  total: AttributionStat;
  models: Record<"v2" | "legacy" | "none", number>;
  bases: Record<AttributionBasis, { channels: Record<AttributionChannel, AttributionStat>; groups: Record<AttributionGroup, AttributionStat> }>;
};

export const ATTRIBUTION_MODEL_VERSION: number;
export const ATTRIBUTION_CHANNELS: Readonly<Record<AttributionChannel, string>>;
export const ATTRIBUTION_CHANNEL_ORDER: readonly AttributionChannel[];
export const ATTRIBUTION_CHANNEL_GROUPS: Readonly<Record<AttributionChannel, AttributionGroup>>;
export const ATTRIBUTION_GROUP_LABELS: Readonly<Record<AttributionGroup, string>>;
export const ATTRIBUTION_BASES: Readonly<Record<AttributionBasis, string>>;
export const GOOGLE_CLICK_ID_KEYS: readonly string[];
export const NAVER_PARAM_KEYS: readonly string[];
export const UTM_KEYS: readonly string[];
export const TOUCH_PARAM_KEYS: readonly string[];
export const SESSION_IDLE_MS: number;

export function parseHost(value: unknown): string | null;
export function isSiteHost(host: string | null | undefined): boolean;
export function isPassThroughHost(host: string | null | undefined): boolean;
export function readInApp(userAgent: string | null | undefined): "kakaotalk" | "naver" | null;
export function evidenceFromParams(params: Record<string, string | null | undefined>, referrer?: string | null, userAgent?: string | null): Record<string, unknown>;
export function classifyEvidence(evidence: Partial<AttributionTouch> & Record<string, unknown>): { channel: AttributionChannel; reason: string };
export function buildTouch(args: { href: string; origin?: string; referrer?: string | null; userAgent?: string | null; now?: string | null; params?: Record<string, string> }): AttributionTouch;
export function isSessionActive(session: AttributionSession | null | undefined, now?: string): boolean;
export function decideTouch(args: { href: string; origin: string; referrer?: string | null; userAgent?: string | null; now: string; session?: AttributionSession | null }): { touch: AttributionTouch | null; key?: string; skip?: string };
export function emptyState(): AttributionState;
export function applyTouch(state: AttributionState | null | undefined, touch: AttributionTouch | null): AttributionState;
export function touchFromLegacyRecord(record: Record<string, any> | null | undefined): AttributionTouch | null;
export function packState(state: AttributionState | null | undefined, maxLength?: number): PackedAttributionState | null;
export function sanitizePackedState(input: unknown): PackedAttributionState | null;
export function unpackState(packed: unknown): (Omit<AttributionState, "v"> & { truncated: boolean }) | null;
export function sanitizeConsent(input: unknown): AttributionConsent;
export function buildPaymentAttributionView(row: Record<string, any> | null | undefined, meta?: { touches?: unknown; consent?: unknown } | null): PaymentAttributionView;
export function basisChannel(view: PaymentAttributionView | null | undefined, basis: AttributionBasis): AttributionChannel;
export function summarizeAttributionViews(items: Array<{ view: PaymentAttributionView; amount: number }>): AttributionSummary;
export function legacyTrafficSource(touch: AttributionTouch | null | undefined): "Google" | "Naver" | "Direct" | "Referral" | "Other";
