import type { ReactNode } from "react";

type IconName = "clock" | "book" | "files" | "filePen" | "fileCheck" | "message" | "download" | "user" | "search" | "list";

export function LineIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z"/><path d="m15.2 10.7 1.3 1.3 2.5-3"/></>,
    files: <><path d="M7 3h8l4 4v11H7zM15 3v4h4M4 6v15h12M10 10h6m-6 4h6"/></>,
    filePen: <><path d="M15 21H5V3h9l4 4v3M14 3v4h4M8 10h4m-4 4h2"/><path d="m13 20 .8-3.4 5-5a1.6 1.6 0 0 1 2.3 2.3l-5 5L13 20Zm4.5-7.1 2.3 2.3"/></>,
    fileCheck: <><path d="M5 3h9l5 5v13H5zM14 3v5h5"/><path d="m8 14 2.5 2.5 5-5"/></>,
    message: <><path d="M4 4h16v12H9l-5 4z"/><path d="M8 9h8M8 12h5"/></>,
    download: <><path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 19h16"/></>,
    user: <><circle cx="9" cy="8" r="3.5"/><path d="M3 20c.7-4 2.7-6 6-6 2.2 0 3.9.9 4.9 2.7M18 10v7M14.5 13.5h7"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.2 15.2 5 5M8 10.7l1.7 1.7 3.5-4"/></>,
    list: <><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
