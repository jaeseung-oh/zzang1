import type { NextConfig } from "next";

const paymentAssetPrefix = process.env.RESETEDU_PAYMENT_ASSET_PREFIX;
if (paymentAssetPrefix && !/^\/__payment-release-[a-z0-9-]+$/.test(paymentAssetPrefix)) {
  throw new Error("Invalid payment release asset prefix");
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: { cpus: 1 },
  output: "export",
  ...(paymentAssetPrefix ? { assetPrefix: paymentAssetPrefix, pageExtensions: ["payment.tsx"] } : {}),
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
