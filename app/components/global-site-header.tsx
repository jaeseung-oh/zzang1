"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AuthNav from "@/app/components/auth-nav";
import HeaderCourseSearch from "@/app/components/header-course-search";
import { siteInfo } from "@/lib/site-info";
import { headerLogoPath } from "@/app/components/SealStamp";
import { homeCourseRank } from "@/lib/course/home-course-order";
import { platformCourseCategories } from "@/lib/course/platform-courses";
import "./account-bar.css";
import styles from "./global-site-header.module.css";

// The first three go to sections of the home page, from any page.
const primaryNavItems = [
  { href: "/#pick", label: "교육 신청" },
  { href: "/#docs", label: "받는 자료" },
  { href: "/#prison", label: "수용자 교육" },
  { href: "/reviews/", label: "수강후기" },
  { href: "/columns/", label: "칼럼" },
];

const menuItems = [
  { href: "/#pick", label: "교육 신청하기" },
  { href: "/courses/", label: "전체 교육과정" },
  { href: "/education-certificates/", label: "받는 자료 안내" },
  { href: "/prison-education/", label: "수용자 교육 안내" },
  { href: "/family-education/", label: "가족교육" },
  { href: "/reviews/", label: "수강후기" },
  { href: "/columns/", label: "전문가 칼럼" },
  { href: "/about/", label: "센터소개" },
  { href: "/about/#support", label: "고객지원" },
];

// Every public course, in the main page order, so a new course is never missing from the menu.
const courseLinks = [...platformCourseCategories]
  .sort((a, b) => homeCourseRank(a.id) - homeCourseRank(b.id))
  .map((course) => ({ href: `/courses/${course.slug}/`, label: course.title }));

// Login, payment and lesson screens keep only the logo and the phone number, so nothing pulls the visitor away.
const FOCUS_PATH = /^\/(?:login|signup|checkout|payment|auth|course-room)(?:\/|$)/;

function isCurrent(pathname: string, href: string) {
  return !href.includes("#") && pathname.replace(/\/?$/, "/").startsWith(href);
}

export default function GlobalSiteHeader() {
  const pathname = usePathname() || "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  if (FOCUS_PATH.test(pathname)) {
    return (
      <header className={`global-site-header ${styles.header}`}>
        <div className={`site-account-bar ${styles.bar}`}>
          <div className={styles.inner}>
            <Link href="/" className={styles.brand} aria-label="리셋 재범방지교육센터 홈">
              <img src={headerLogoPath} alt="리셋 재범방지교육센터 로고" width={44} height={44} />
              <span>리셋 재범방지교육센터</span>
            </Link>
            <a href={siteInfo.supportPhoneHref} className={styles.call}>전화 문의 <span>{siteInfo.supportPhone}</span></a>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header ref={header} className={`global-site-header ${styles.header}`}>
      {/* The routing Worker adds its own account bar to older builds whose header has no direct
          .site-account-bar child. Keep this class here so that bar is not added twice. */}
      <div className={`site-account-bar ${styles.bar}`}>
        <div className={styles.inner}>
          <Link href="/" className={styles.brand} aria-label="리셋 재범방지교육센터 홈" onClick={closeMenu}>
            <img src={headerLogoPath} alt="리셋 재범방지교육센터 로고" width={44} height={44} />
            <span>리셋 재범방지교육센터</span>
          </Link>
          <nav aria-label="주요 메뉴" className={styles.nav}>
            {primaryNavItems.map((item) => (
              <Link key={item.href} href={item.href} className="reset-nav-link" aria-current={isCurrent(pathname, item.href) ? "page" : undefined} onClick={closeMenu}>{item.label}</Link>
            ))}
          </nav>
          <div className={styles.account}><AuthNav variant="siteHeader" onNavigate={closeMenu} /></div>
          <button ref={menuButton} type="button" className={styles.menuButton} aria-label={menuOpen ? "전체 메뉴 닫기" : "전체 메뉴 열기"} aria-expanded={menuOpen} aria-controls="site-full-menu" onClick={() => setMenuOpen((open) => !open)}>
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      <div id="site-full-menu" className={styles.menu} hidden={!menuOpen}>
        <div className={styles.menuInner}>
          <HeaderCourseSearch key={pathname} />
          <AuthNav variant="menu" onNavigate={closeMenu} />
          <nav aria-label="전체 메뉴">
            <ul className={styles.menuLinks}>
              {menuItems.map((item) => <li key={item.href}><Link href={item.href} prefetch={false} aria-current={isCurrent(pathname, item.href) ? "page" : undefined} onClick={closeMenu}>{item.label}</Link></li>)}
            </ul>
            <p className={styles.menuTitle}>사건유형별 교육</p>
            <ul className={styles.courseLinks}>
              {courseLinks.map((item) => <li key={item.href}><Link href={item.href} prefetch={false} aria-current={isCurrent(pathname, item.href) ? "page" : undefined} onClick={closeMenu}>{item.label}</Link></li>)}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}
