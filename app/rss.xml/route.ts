import { columnHref, columnsPath, getColumns } from "@/lib/columns/catalog";
import { columnFeedPath, siteOrigin } from "@/lib/seo/public-pages";

export const dynamic = "force-static";

const entities: Record<string, string> = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
};

// Inline markdown used in column bodies: **bold**, ***key***, [text](/path or https://...).
function inlineHtml(value: string) {
  return escapeXml(value)
    .replace(/\*{2,3}([^*]+)\*{2,3}/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((\/[\w/.-]*|https:\/\/[^)\s]+)\)/g, (_, text, href) => `<a href="${href.startsWith("/") ? siteOrigin + href : href}">${text}</a>`);
}

function escapeXml(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/[&<>"']/g, (character) => entities[character]);
}

export async function GET() {
  const items = (await getColumns()).map((column) => {
    const url = escapeXml(siteOrigin + columnHref(column.slug));
    const date = new Date(column.publishedAt + "T00:00:00+09:00");
    const body = column.body.replace(/^:::document\n|^:::$/gm, "").split(/\n\s*\n/).map((block) => block.trim())
      // Layout markers render as figures and links on the page; the feed carries the text only.
      .filter((block) => !/^\[\[(?:figure|button|sign)\b/.test(block)).map((paragraph) => {
      const source = paragraph.match(/^\[\[source:([^|]+)\|(https:\/\/[^\]]+)\]\]$/);
      if (source) return `<p><a href="${escapeXml(source[2])}">${escapeXml(source[1])}</a></p>`;
      if (paragraph.startsWith("|")) {
        return paragraph.split("\n").filter((line) => !/^\|[\s|:-]+\|$/.test(line))
          .map((line) => `<p>${escapeXml(line.replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()).join(" / "))}</p>`).join("");
      }
      const heading = paragraph.match(/^(#{2,3}) (.+)$/);
      if (heading) return `<h${heading[1].length}>${inlineHtml(heading[2])}</h${heading[1].length}>`;
      paragraph = paragraph.replace(/^> /gm, "");
      const image = paragraph.match(/^!\[([^\]]+)\]\((\/images\/[\w/.-]+)\)$/);
      if (image) return `<p><img src="${escapeXml(siteOrigin + image[2])}" alt="${escapeXml(image[1])}"></p>`;
      if (paragraph.startsWith("- ")) return `<ul>${paragraph.split("\n").map((line) => `<li>${inlineHtml(line.replace(/^- /, ""))}</li>`).join("")}</ul>`;
      return `<p>${inlineHtml(paragraph).replaceAll("\n", "<br>")}</p>`;
    }).join("");
    return `<item>
<title>${escapeXml(column.title)}</title>
<link>${url}</link>
<guid isPermaLink="true">${url}</guid>
<pubDate>${date.toUTCString()}</pubDate>
<description>${escapeXml(body)}</description>
</item>`;
  });

  // The newest real content change, not the build time.
  const lastModified = (await getColumns()).map((column) => column.updatedAt).sort().at(-1);
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>리셋재범방지교육센터 전문가 칼럼</title>
<link>${siteOrigin}${columnsPath}</link>
<description>재범방지교육과 양형자료 준비를 안내하는 전문가 칼럼</description>
<language>ko</language>
${lastModified ? `<lastBuildDate>${new Date(lastModified + "T00:00:00+09:00").toUTCString()}</lastBuildDate>` : ""}
<atom:link href="${siteOrigin}${columnFeedPath}" rel="self" type="application/rss+xml"/>
${items.join("\n")}
</channel>
</rss>`;

  return new Response(feed, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
