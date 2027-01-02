import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Suspense } from "react";
import IdleSessionGuard from "./components/idle-session-guard";
import NaverProfileGuard from "./components/naver-profile-guard";
import GlobalSiteHeader from "./components/global-site-header";
import LegalFooter from "./components/legal-footer";
import GoogleAnalyticsPageTracker from "./components/analytics/google-analytics";
import NaverAnalyticsPageTracker from "./components/analytics/naver-analytics";
import ReadabilityRouteClass from "./components/readability-route-class";
import { shareImage } from "@/lib/seo/share-image";
import { readabilityBodyClassScript } from "@/lib/readability-route";
import { AttributionCapture } from "./components/conversion-tools";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#07111f",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://resetedu.kr"),
  title: "리셋 재범방지교육센터 | 온라인 재범방지교육",
  description: "사건유형별 온라인 재범방지교육과 수료증·재발방지계획서 등 양형자료 준비를 안내합니다.",
  openGraph: { title: "리셋 재범방지교육센터 | 온라인 재범방지교육", description: "사건유형별 온라인 재범방지교육과 수료증·재발방지계획서 등 양형자료 준비를 안내합니다.", url: "https://resetedu.kr", siteName: "리셋 재범방지교육센터", locale: "ko_KR", type: "website", images: [shareImage] },
  twitter: { card: "summary_large_image", images: [shareImage] },
  // Setting icons here turns off the tags Next.js adds for app/icon.png and app/apple-icon.png, so all three are listed.
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" }, { url: "/icon.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  other: {
    "naver-site-verification": "bc88a8e10a9a6ca9a188bcdf4a6d351d34c6bfdb",
  },
};

const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";
const googleAdsId = "AW-18408125908";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${googleAdsId}`} strategy="afterInteractive" />
        <Script id="google-tag" strategy="afterInteractive">
          {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              var paymentReturnPage = /^\\/(?:prison-education\\/)?payment\\/(?:success|fail)\\/?$/.test(location.pathname);
              var paymentTagContext = paymentReturnPage ? {
                page_location: location.origin + '/payment/',
                page_path: '/payment/',
                send_page_view: false,
                allow_ad_personalization_signals: false,
                page_referrer: location.origin + '/',
                page_title: '결제',
                user_data: {}
              } : {};
              gtag('config', '${googleAdsId}', { ...paymentTagContext, allow_ad_personalization_signals: false });
              ${gaMeasurementId ? `gtag('config', '${gaMeasurementId}', { ...paymentTagContext, send_page_view: false });` : ""}
            `}
        </Script>
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: readabilityBodyClassScript }} />
        <Suspense fallback={null}><NaverAnalyticsPageTracker /></Suspense>
        {gaMeasurementId ? <Suspense fallback={null}><GoogleAnalyticsPageTracker /></Suspense> : null}
        <AttributionCapture /><ReadabilityRouteClass /><IdleSessionGuard /><NaverProfileGuard /><GlobalSiteHeader /><div className="site-content min-h-screen bg-white">{children}</div><LegalFooter />
      </body>
    </html>
  );
}
