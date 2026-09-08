"use client";
import { cookieConsentCookieName } from "@/source/config";
import { animateModal } from "@/source/helpers/gsap.config";
import gsap from "gsap";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Cookies from "universal-cookie";

const CookieConsent = () => {
  const path = usePathname();
  const mainRef = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let accepted: unknown;
    try {
      accepted = new Cookies().get(cookieConsentCookieName);
    } catch (error) {
      console.error(error);
    }
    if (!accepted) setVisible(true);
  }, []);

  useLayoutEffect(() => {
    if (!visible || hasAnimated.current || !mainRef.current) return;
    hasAnimated.current = true;
    gsap.fromTo(mainRef.current, animateModal.in.from, animateModal.in.to);
  }, [visible]);

  if (!visible) return <></>;
  if (path.startsWith("/read")) return <></>;

  const accept = () => {
    try {
      const cookie = new Cookies();
      cookie.set(cookieConsentCookieName, "accepted", {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    } catch (error) {
      console.error(error);
    }

    if (!mainRef.current) return setVisible(false);
    gsap.to(mainRef.current, {
      ...animateModal.out,
      onComplete: () => setVisible(false),
    });
  };

  return (
    <div
      ref={mainRef}
      className="gsap-init fixed inset-x-0 bottom-0 z-[80] bg-sub-bg border-t border-white/10"
    >
      <div className="px-6 md:px-10 xl:px-16 max-w-[1920px] mx-auto py-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <p className="opacity-90 text-sm sm:text-base">
          We use cookies to keep you signed in and remember your reading
          preferences.{" "}
          <Link
            href="/privacy"
            className="text-highlight hover:underline whitespace-nowrap"
          >
            Privacy Policy
          </Link>
        </p>
        <button
          onClick={accept}
          className="shrink-0 self-start sm:self-auto bg-highlight hover:bg-highlight-dark px-6 py-2 rounded-lg"
        >
          Got it
        </button>
      </div>
    </div>
  );
};
export default CookieConsent;
