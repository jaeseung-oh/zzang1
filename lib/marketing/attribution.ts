import {
  TOUCH_PARAM_KEYS,
  applyTouch,
  buildTouch,
  decideTouch,
  legacyTrafficSource,
  packState,
  touchFromLegacyRecord,
  unpackState,
  type AttributionSession,
  type AttributionState,
  type AttributionTouch,
  type PackedAttributionState,
} from "./attribution-model";

export const attributionParamKeys = TOUCH_PARAM_KEYS;

// Read by every build (including the legacy checkout and payment completion pages) and sent with payments.
export const attributionStorageKey = "resetedu:attribution";
// Visit history kept only by this build. Older builds never write it, so it survives their overwrites.
export const attributionStateKey = "resetedu:attribution:v2";
export const attributionSessionKey = "resetedu:attribution:session";
// Naver measurement is on unless refused (see lib/analytics/naver.ts).
const naverConsentStorageKey = "resetedu:naver:consent:v2";

export type AttributionParams = Partial<Record<string, string>>;
export type TrafficSource = "Google" | "Naver" | "Direct" | "Referral" | "Other";

export type StoredAttribution = {
  capturedAt: string;
  landingPage: string;
  referrer: string | null;
  trafficSource: TrafficSource;
  trafficMedium?: string | null;
  trafficCampaign?: string | null;
  trafficKeyword?: string | null;
  trafficContent?: string | null;
  googleGclid?: string | null;
  googleGbraid?: string | null;
  googleWbraid?: string | null;
  naverKeyword?: string | null;
  naverQuery?: string | null;
  naverCampaign?: string | null;
  naverAdGroup?: string | null;
  naverAd?: string | null;
  naverMedia?: string | null;
  // Kept empty from v2 on: the stored visit no longer travels in internal URLs.
  params: AttributionParams;
  attributionVersion?: number;
  touches?: PackedAttributionState | null;
  consent?: { naverMeasurement: "granted" | "denied" | "unset" };
};

/** Legacy-shaped snapshot of the visit that best explains a payment: last ad, else last non-direct, else latest. */
export function toStoredAttribution(state: AttributionState, consent?: StoredAttribution["consent"]): StoredAttribution | null {
  const touch: AttributionTouch | null = state.lastAd || state.lastNonDirect || state.last;
  if (!touch) return null;
  const naver = touch.naver || {};
  const utm = touch.utm || {};
  return {
    capturedAt: touch.at || state.updatedAt || new Date().toISOString(),
    landingPage: touch.landingPage || "",
    referrer: touch.referrer || null,
    trafficSource: legacyTrafficSource(touch),
    trafficMedium: utm.medium || null,
    trafficCampaign: utm.campaign || naver.campaign || null,
    trafficKeyword: touch.channel === "naver_ad" ? naver.keyword || naver.query || utm.term || null : utm.term || null,
    trafficContent: utm.content || null,
    googleGclid: touch.gclid || null,
    googleGbraid: touch.gbraid || null,
    googleWbraid: touch.wbraid || null,
    naverKeyword: naver.keyword || null,
    naverQuery: naver.query || null,
    naverCampaign: naver.campaign || utm.campaign || null,
    naverAdGroup: naver.adGroup || null,
    naverAd: naver.ad || null,
    naverMedia: naver.media || null,
    params: {},
    attributionVersion: 2,
    touches: packState(state),
    consent: consent || { naverMeasurement: "unset" },
  };
}

export function buildAttributionSnapshot(args: { href: string; origin: string; search: string; referrer?: string | null; now?: string }): StoredAttribution {
  const touch = buildTouch({ href: args.href, origin: args.origin, referrer: args.referrer || null, now: args.now || new Date().toISOString() });
  return toStoredAttribution(applyTouch(null, touch)) as StoredAttribution;
}

function readJson<T>(storage: Storage, key: string): T | null {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function readConsent(): StoredAttribution["consent"] {
  try {
    const value = window.localStorage.getItem(naverConsentStorageKey);
    return { naverMeasurement: value === "denied" ? "denied" : "granted" };
  } catch {
    return { naverMeasurement: "unset" };
  }
}

export function readStoredAttribution(): StoredAttribution | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = readJson<StoredAttribution>(window.localStorage, attributionStorageKey) || readJson<StoredAttribution>(window.sessionStorage, attributionStorageKey);
    // The measurement choice can change after capture, so report the current one.
    return parsed && typeof parsed === "object" && parsed.trafficSource ? { ...parsed, consent: readConsent() } : null;
  } catch {
    return null;
  }
}

function readState(legacy: StoredAttribution | null): AttributionState | null {
  const stored = readJson<{ v?: number; packed?: PackedAttributionState }>(window.localStorage, attributionStateKey);
  const unpacked = stored?.packed ? unpackState(stored.packed) : null;
  const fromShared = !unpacked && legacy?.attributionVersion === 2 && legacy.touches ? unpackState(legacy.touches) : null;
  const restored = unpacked || fromShared;
  let state: AttributionState | null = restored ? { v: 2, ...restored } : null;
  // Pages from older builds (checkout, payment completion, prison education) still rewrite the shared key
  // in the old format when they see ad parameters. Fold such a newer visit in instead of losing it.
  if (legacy && legacy.attributionVersion !== 2) {
    const legacyTouch = touchFromLegacyRecord(legacy);
    const legacyAt = Date.parse(legacy.capturedAt || "");
    const stateAt = Date.parse(state?.updatedAt || "");
    if (legacyTouch && (!state || (Number.isFinite(legacyAt) && (!Number.isFinite(stateAt) || legacyAt > stateAt)))) {
      state = applyTouch(state, legacyTouch);
    }
  }
  return state;
}

export function captureCurrentAttribution(): StoredAttribution | null {
  if (typeof window === "undefined") return null;
  try {
    const now = new Date().toISOString();
    const legacy = readStoredAttribution();
    let state = readState(legacy);
    const session = readJson<AttributionSession>(window.sessionStorage, attributionSessionKey);
    const decision = decideTouch({
      href: window.location.href,
      origin: window.location.origin,
      referrer: document.referrer,
      userAgent: window.navigator.userAgent,
      now,
      session,
    });
    if (decision.touch) state = applyTouch(state, decision.touch);
    const nextSession: AttributionSession = {
      startedAt: session?.startedAt && !decision.touch ? session.startedAt : now,
      lastSeenAt: now,
      touchKey: decision.touch ? decision.key : session?.touchKey,
    };
    window.sessionStorage.setItem(attributionSessionKey, JSON.stringify(nextSession));
    if (!state) return legacy;
    window.localStorage.setItem(attributionStateKey, JSON.stringify({ v: 2, packed: packState(state, 6000) }));
    const stored = toStoredAttribution(state, readConsent());
    if (stored) {
      window.localStorage.setItem(attributionStorageKey, JSON.stringify(stored));
      window.sessionStorage.removeItem(attributionStorageKey);
    }
    return stored;
  } catch {
    return null;
  }
}

export function getStoredAttributionParams(): AttributionParams {
  const stored = readStoredAttribution();
  return stored?.params || {};
}
