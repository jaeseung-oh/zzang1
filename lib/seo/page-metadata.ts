import type { Metadata } from "next";
import { shareImage } from "./share-image";

// Metadata for a static public page: the same title and description in <head>,
// Open Graph and Twitter, so a page never inherits the layout's generic og:description.
// Keep titles within 40 and descriptions within 80 characters (test/seo-meta-length.test.mjs).
export function pageMetadata({ title, description, path, absolute = false, image = shareImage }: { title: string; description: string; path: string; absolute?: boolean; image?: typeof shareImage }): Metadata {
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: "https://resetedu.kr" + path, siteName: "리셋 재범방지교육센터", locale: "ko_KR", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
