import type { NextConfig } from "next";

const APPROVED_ADS_LABEL = "8QAaCN7_lMUdENTr1slE";

if (process.env.NODE_ENV === "production") {
  const adsLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL;
  if (!adsLabel) {
    throw new Error(
      "빌드 오류: NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL 가 설정되지 않았습니다. " +
        ".env.local 에 승인된 전환 레이블을 설정한 후 다시 빌드하세요."
    );
  }
  if (adsLabel !== APPROVED_ADS_LABEL) {
    throw new Error(
      `빌드 오류: NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL "${adsLabel}" 는 승인된 값이 아닙니다.`
    );
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: { cpus: 1 },
  output: "export",
  assetPrefix: process.env.RESETEDU_RELEASE_ASSET_PREFIX || undefined,
  deploymentId: process.env.RESETEDU_GENERAL_RELEASE_ID || undefined,
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
