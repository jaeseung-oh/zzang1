const existingApiBase = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL;

export const prisonApiBase = (process.env.NEXT_PUBLIC_PRISON_API_BASE_URL || existingApiBase || "").replace(/\/$/, "");
export const prisonAssetPrefix = process.env.NEXT_PUBLIC_PRISON_API_BASE_URL ? "/__prison-release" : "";

export function getPrisonConfirmUrl(existingConfirmUrl: string) {
  return process.env.NEXT_PUBLIC_PRISON_API_BASE_URL
    ? new URL(`${prisonApiBase}/api/payments/confirm`, window.location.origin).toString()
    : existingConfirmUrl;
}
