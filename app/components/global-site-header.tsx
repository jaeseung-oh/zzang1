"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AuthNav from "@/app/components/auth-nav";
import HeaderCourseSearch from "@/app/components/header-course-search";
import { buttonClass } from "@/app/components/ui/button-styles";
import { centerLogoPath } from "@/app/components/SealStamp";
import { platformCourseCategories } from "@/lib/course/platform-courses";
import { homeCourseRank } from "@/lib/course/home-course-order";
import "./account-bar.css";
import { COLUMNS_LINKED } from "@/lib/columns/visibility";

const primaryNavItems = [
  { href: "/about", label: "센터소개" },
  { href: "/prison-education", label: "수용자 교육 안내" },
  { href: "/reviews", label: "수강후기" },
  ...(COLUMNS_LINKED ? [{ href: "/columns", label: "전문가 칼럼" }] : []),
  { href: "/about#support", label: "고객지원" },
];

const desktopCourseOrder = [
  "dui",
  "sexual-offense-prevention",
  "digital-sexual-crime-prevention",
  "prostitution-prevention",
  "violence-prevention",
  "digital-crime",
  "unlicensed-driving-prevention",
  "voice-phishing-prevention",
  "reckless-retaliatory-driving-prevention",
  "fraud-prevention",
  "gambling-relapse-prevention",
  "drug-rehab-prevention",
  "hangover-driving-prevention",
  "defamation-insult-prevention",
  "legal-compliance-awareness",
] as const;

// Every public course appears in the menu: the listed order first, then any other course in the
// main page order, so a newly added course is never missing from the header.
const orderedDesktopCourses = [
  ...desktopCourseOrder
    .map((courseId) => platformCourseCategories.find((course) => course.id === courseId))
    .filter((course): course is (typeof platformCourseCategories)[number] => Boolean(course)),
  ...platformCourseCategories
    .filter((course) => !(desktopCourseOrder as readonly string[]).includes(course.id))
    .sort((a, b) => homeCourseRank(a.id) - homeCourseRank(b.id)),
];

const courseLinks = [
  { href: "/courses", label: "전체 교육과정" },
  ...orderedDesktopCourses.map((course) => ({ href: "/courses/" + course.slug, label: course.title })),
  { href: "/family-education", label: "가족교육" },
];

const mobileMenuItems = [
  { href: "/about", label: "센터소개" },
  { href: "/courses", label: "교육과정" },
  { href: "/family-education", label: "가족교육" },
  { href: "/prison-education", label: "수용자 교육 안내" },
  { href: "/reviews", label: "수강후기" },
  ...(COLUMNS_LINKED ? [{ href: "/columns", label: "전문가 칼럼" }] : []),
  { href: "/about#support", label: "고객지원" },
];

function isActive(pathname: string, href: string) {
  const current = pathname.replace(/\/$/, "") || "/";
  const target = href.split("#")[0].split("?")[0].replace(/\/$/, "") || "/";
  return current === target || (target !== "/" && current.startsWith(target + "/"));
}

function linkClass(active: boolean) {
  return active
    ? "reset-nav-link reset-nav-link-active whitespace-nowrap px-2 py-3 text-[#2457C5]"
    : "reset-nav-link whitespace-nowrap px-2 py-3 text-[#111827]";
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg className="h-5 w-5 fill-none stroke-current" viewBox="0 0 24 24" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      {open ? <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></> : <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>}
    </svg>
  );
}

export default function GlobalSiteHeader() {
  const pathname = usePathname() || "/";
  const isHome = pathname === "/";
  const courseActive = isActive(pathname, "/courses");
  const [selection, setSelection] = useState({ pathname: "", href: "" });
  const setSelectedNavHref = (href: string) => setSelection({ pathname, href });
  const displayedActiveHref = (selection.pathname === pathname && selection.href) || (courseActive ? "/courses" : primaryNavItems.find((item) => isActive(pathname, item.href))?.href || "");
  const [courseMenuOpen, setCourseMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  function closeCourseMenu() {
    setCourseMenuOpen(false);
  }

  function closeAllMenus() {
    setCourseMenuOpen(false);
    setMobileMenuOpen(false);
  }

  return (
    <header className="global-site-header sticky top-0 z-50 border-b border-slate-200 bg-white/95 text-slate-950 shadow-sm backdrop-blur">
      <nav aria-label="계정 메뉴" className="site-account-bar">
        <div className="site-account-bar-inner">
          <span className="site-account-bar-tagline">온라인 재범방지교육 전문기관</span>
          <AuthNav variant="accountBar" onNavigate={closeAllMenus} />
        </div>
      </nav>
      <div className="mobile-header-row mx-auto flex max-w-7xl flex-col px-3 py-1 sm:px-6 lg:hidden">
        <div className="mobile-top-row flex w-full items-center justify-between gap-2">
          <Link href="/" className="mobile-brand-link flex min-w-0 items-center gap-1.5 text-left" aria-label="리셋 재범방지교육센터 홈" onClick={closeAllMenus}>
            <img src={centerLogoPath} alt="리셋 재범방지교육센터 로고" width={30} height={30} style={{ width: 30, height: 30 }} className="h-[30px] w-[30px] shrink-0 object-contain" />
            <span className="mobile-brand-text min-w-0 whitespace-nowrap text-[13px] font-black leading-none text-[#173968]">리셋재범방지<wbr />교육센터</span>
          </Link>
          <HeaderCourseSearch key={pathname} mobile onOpen={closeAllMenus} />
        </div>
        <nav aria-label="모바일 빠른 메뉴" className="mobile-quick-links grid w-full grid-cols-5 gap-1">
          <Link href="/courses" onClick={closeAllMenus} className="mobile-course-trigger flex min-h-11 min-w-0 items-center justify-center whitespace-nowrap rounded-[10px] border border-[#BFD0EA] bg-[#EFF6FF] px-0.5 text-[11px] font-black text-[#1E3A8A]">교육과정</Link>
          {(!isHome || !COLUMNS_LINKED) && <Link href="/family-education" onClick={closeAllMenus} className="flex min-h-11 min-w-0 items-center justify-center whitespace-nowrap rounded-[10px] border border-[#BFD0EA] bg-white px-0.5 text-[11px] font-black text-[#173968]">가족교육</Link>}
          <Link href="/prison-education" onClick={closeAllMenus} className="flex min-h-11 min-w-0 items-center justify-center whitespace-nowrap rounded-[10px] border border-[#D8E0E8] bg-white px-0.5 text-center text-[10px] font-black leading-tight text-[#1F2937]">수용자교육</Link>
          <Link href="/reviews" onClick={closeAllMenus} className="flex min-h-11 min-w-0 items-center justify-center whitespace-nowrap rounded-[10px] border border-[#B8934F] bg-[#D3B271] px-0.5 text-[11px] font-black text-[#111827]">수강후기</Link>
          {isHome && COLUMNS_LINKED && <Link href="/columns" onClick={closeAllMenus} className="flex min-h-11 min-w-0 items-center justify-center whitespace-nowrap rounded-[10px] border border-[#BFD0EA] bg-white px-0.5 text-[11px] font-black text-[#173968]">전문가 칼럼</Link>}
          <button type="button" aria-label={mobileMenuOpen ? "모바일 메뉴 닫기" : "모바일 전체 메뉴 열기"} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)} className={(mobileMenuOpen ? "border-[#173968] bg-[#173968] !text-white" : "border-[#D8E0E8] bg-white text-[#1F2937]") + " mobile-menu-trigger flex min-h-11 min-w-0 items-center justify-center rounded-[10px] border"}>
            <MenuIcon open={mobileMenuOpen} />
          </button>
        </nav>
      </div>
      {mobileMenuOpen ? (
        <div className="mobile-menu-panel absolute inset-x-0 z-[80] border-t border-slate-100 bg-white px-4 py-4 shadow-[0_24px_70px_rgba(15,23,42,0.18)] lg:hidden">
          <nav aria-label="모바일 전체 메뉴" className="mx-auto grid max-w-md gap-2 text-[15px] font-black text-slate-950">
            {mobileMenuItems.map((item) => (
              <Link key={item.href + item.label} href={item.href} onClick={closeAllMenus} aria-current={displayedActiveHref === item.href ? "page" : undefined} className="flex min-h-[48px] items-center justify-center rounded-xl border border-[#D8E0E8] bg-white px-4 py-3 text-center text-[15px] font-black text-[#1F2937] transition hover:border-[#173968] hover:bg-[#F1F6FD] hover:text-[#2457C5]">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
      <div className="desktop-header-row mx-auto hidden w-full flex-nowrap items-center justify-between gap-3 px-4 py-3 lg:flex">
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-label="리셋 재범방지교육센터 홈" onClick={closeCourseMenu}>
            <img src={centerLogoPath} alt="리셋 재범방지교육센터 로고" width={40} height={40} style={{ width: 40, height: 40 }} className="h-10 w-10 xl:h-11 xl:w-11 shrink-0 object-contain" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="whitespace-nowrap text-[16px] font-black leading-tight text-[#173968] xl:text-lg">리셋재범방지교육센터</span>
              <span className="hidden text-xs font-bold leading-tight text-slate-500 xl:block">Prevention Education Center</span>
            </span>
          </Link>
        </div>

        <nav aria-label="주요 메뉴" className="flex w-auto items-center justify-center gap-1 overflow-visible xl:gap-2 pb-0 text-sm font-bold text-slate-700">
          <Link href="/about" className={linkClass(displayedActiveHref === "/about")} onClick={() => { setSelectedNavHref("/about"); closeCourseMenu(); }}>센터소개</Link>

          <div className="relative shrink-0" onMouseEnter={() => setCourseMenuOpen(true)} onMouseLeave={closeCourseMenu}>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={courseMenuOpen}
              onClick={() => { setSelectedNavHref("/courses"); setCourseMenuOpen((open) => !open); }}
              onBlur={(event) => {
                if (!event.currentTarget.parentElement?.contains(event.relatedTarget as Node | null)) closeCourseMenu();
              }}
              className={linkClass(displayedActiveHref === "/courses") + " cursor-pointer"}
            >
              교육과정
            </button>
            {courseMenuOpen ? (
              <>
                <div className="absolute left-0 top-full z-[70] grid max-h-[min(70vh,420px)] w-[300px] gap-1 overflow-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_18px_45px_rgba(15,23,42,0.18)]" role="menu">
                  {courseLinks.map((item) => (
                    <Link key={item.href + item.label} href={item.href} role="menuitem" onClick={() => { setSelectedNavHref("/courses"); closeCourseMenu(); }} className="reset-dropdown-item rounded-xl px-3 py-2 text-sm font-bold text-slate-800 hover:bg-[#F1F6FD] hover:text-[#2457C5] focus:bg-[#F1F6FD] focus:text-[#2457C5] focus:outline-none">
                      {item.label}
                    </Link>
                  ))}
                </div>
              </>
            ) : null}
          </div>

          {primaryNavItems.slice(1).map((item) => (
            <Link key={item.href} href={item.href} aria-current={displayedActiveHref === item.href ? "page" : undefined} className={linkClass(displayedActiveHref === item.href)} onClick={() => { setSelectedNavHref(item.href); closeCourseMenu(); }}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <HeaderCourseSearch key={pathname} onOpen={closeAllMenus} />
          <Link href="/courses/" onClick={closeCourseMenu} className={buttonClass("warning", "sm", "shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-black")}>교육 신청하기</Link>
        </div>
      </div>
    </header>
  );
}
