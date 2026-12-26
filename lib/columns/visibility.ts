// Expert columns are hidden from site navigation for now (user request 2026-12-09):
// no menu, home, course, FAQ or prison links point to /columns/. The column pages,
// sitemap and RSS stay published, so they remain reachable by URL and search.
// Exception (user request 2026-12-26): the home page band, components/columns/home-column-guide.tsx,
// always links to three columns and the list, and the site header and footer link to /columns/ (redesign request
// 2026-12-26), and each course page links to one or two related columns. FAQ and prison links stay off.
// Set to true to show the links again.
export const COLUMNS_LINKED = false;

export const isColumnHref = (href: string) => href === "/columns" || href.startsWith("/columns/");
