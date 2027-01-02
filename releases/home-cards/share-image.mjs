// /prison-education/ is served from an older pinned build whose <head> has no share image. The router adds
// the same tags the general build writes (lib/seo/share-image.ts) without rebuilding that page. Existing
// image tags are removed first, so a later prison build that has them still ends up with exactly one.
const url = "https://resetedu.kr/images/og/cards/prison-education.png";
const alt = "수용자 재범방지교육";

export const shareImageTags = [
    ["property", "og:image", url],
    ["property", "og:image:width", "1200"],
    ["property", "og:image:height", "630"],
    ["property", "og:image:alt", alt],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:image", url],
    ["name", "twitter:image:width", "1200"],
    ["name", "twitter:image:height", "630"],
    ["name", "twitter:image:alt", alt],
].map(([key, name, content]) => `<meta ${key}="${name}" content="${content}"/>`).join("");

export function addShareImage(rewriter) {
    const remove = { element(element) { element.remove(); } };
    return rewriter
        .on('meta[property^="og:image"]', remove)
        .on('meta[name="twitter:card"]', remove)
        .on('meta[name^="twitter:image"]', remove)
        .on("head", { element(element) { element.append(shareImageTags, { html: true }); } });
}
