"use client";

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getFirebaseServices } from "@/lib/firebase/client";
import { getUserProfile } from "@/lib/firebase/user-profile";
import { hasNaverCertificateIdentity, isNaverMemberUid, isNaverSignupInProgress } from "@/lib/auth/naver-login";

// A Naver member is signed in before the sign-up form (실명·생년월일·연락처·약관) is saved. If the
// member leaves the form, this ends the session and sends the member back to Naver login, which
// shows the form again. Pages the form itself links to stay open, as does a form still open in
// another tab. Payment result pages are exempt so a sign-out never interrupts payment confirmation;
// checkout is still guarded. A failed profile read never signs anyone out (fail open); email members are never
// checked.
const EXEMPT_PATH_PREFIXES = ["/auth/naver", "/terms", "/privacy-policy", "/refund-policy", "/payment", "/prison-education/payment"];

function isExemptPath(pathname: string) {
  return EXEMPT_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/") || pathname.startsWith(prefix + "-") || pathname.startsWith(prefix + "."));
}

export default function NaverProfileGuard() {
  const pathname = usePathname() || "/";
  const [user, setUser] = useState<User | null>(null);
  const completeUidRef = useRef("");
  const redirectingRef = useRef(false);

  useEffect(() => {
    const { auth } = getFirebaseServices();
    return onAuthStateChanged(auth, (nextUser) => setUser(nextUser && !nextUser.isAnonymous ? nextUser : null));
  }, []);

  useEffect(() => {
    if (!user || !isNaverMemberUid(user.uid) || completeUidRef.current === user.uid || redirectingRef.current) return;
    if (isExemptPath(pathname) || isNaverSignupInProgress(user.uid)) return;
    let cancelled = false;
    void (async () => {
      let profile;
      try {
        profile = await getUserProfile(user.uid);
      } catch (error) {
        console.error("[naver-profile-guard:read-failed]", error instanceof Error ? error.message.slice(0, 80) : "unknown");
        return;
      }
      if (cancelled || redirectingRef.current) return;
      if (hasNaverCertificateIdentity(profile)) {
        completeUidRef.current = user.uid;
        return;
      }
      // Re-check after the read: the member may have signed out, or opened the form in another tab.
      if (getFirebaseServices().auth.currentUser?.uid !== user.uid || isNaverSignupInProgress(user.uid)) return;
      redirectingRef.current = true;
      const next = window.location.pathname + window.location.search;
      await signOut(getFirebaseServices().auth).catch(() => undefined);
      const target = new URL("/login/", window.location.origin);
      target.searchParams.set("provider", "naver");
      target.searchParams.set("auth_error", "naver_incomplete");
      if (next && next !== "/" && !next.startsWith("/login")) target.searchParams.set("next", next);
      window.location.replace(target.toString());
    })();
    return () => {
      cancelled = true;
    };
  }, [user, pathname]);

  return null;
}
