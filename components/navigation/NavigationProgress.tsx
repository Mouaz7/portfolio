"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";

/** Starts the bar: keyboard shortcuts and the route loading fallback send it. */
export const NAVIGATION_START_EVENT = "portfolio:navigation-start";
/** Ends the bar: the route loading fallback sends it when the page replaces it. */
export const NAVIGATION_END_EVENT = "portfolio:navigation-end";

// Navigations that finish sooner than this never show the bar, so a
// prefetched page appears without any flash.
const SHOW_AFTER_MS = 120;
// A click that never becomes a navigation must not leave the bar running.
const GIVE_UP_MS = 10_000;

function isInternalNavigation(anchor: HTMLAnchorElement): boolean {
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.hasAttribute("download")) return false;
  const url = new URL(anchor.href, window.location.href);
  return url.origin === window.location.origin
    && url.pathname !== window.location.pathname
    && !url.pathname.startsWith("/api/");
}

/**
 * A GitHub-style progress line at the top of the page. It starts on the
 * click, before the server has answered, and completes once the new page has
 * replaced the route loading fallback. The animation is pure CSS on transform
 * and opacity; the only script is one click listener and two events.
 */
export default function NavigationProgress() {
  const pathname = usePathname();
  const startedAt = useRef<number | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const giveUpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishRef = useRef<() => void>(() => undefined);
  const statusRef = useRef<HTMLSpanElement>(null);
  const announceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { dictionary } = useI18n();
  const loadingText = useRef(dictionary.common.loading);
  useEffect(() => {
    loadingText.current = dictionary.common.loading;
  }, [dictionary]);

  useEffect(() => {
    const root = document.documentElement;
    // Screen readers skip a live region that arrives already filled, so the
    // region below is always in the page and only its text changes. A wait
    // shorter than the bar's delay is not announced either.
    const clearAnnouncement = () => {
      if (announceTimer.current !== null) clearTimeout(announceTimer.current);
      announceTimer.current = null;
      if (statusRef.current) statusRef.current.textContent = "";
    };
    const announce = () => {
      if (announceTimer.current !== null) return;
      announceTimer.current = setTimeout(() => {
        announceTimer.current = null;
        if (statusRef.current) statusRef.current.textContent = loadingText.current;
      }, SHOW_AFTER_MS);
    };
    const start = () => {
      if (startedAt.current !== null) return;
      if (hideTimer.current !== null) clearTimeout(hideTimer.current);
      startedAt.current = performance.now();
      root.dataset.navigation = "pending";
      giveUpTimer.current = setTimeout(() => finishRef.current(), GIVE_UP_MS);
    };
    const finish = () => {
      clearAnnouncement();
      if (giveUpTimer.current !== null) clearTimeout(giveUpTimer.current);
      giveUpTimer.current = null;
      if (startedAt.current === null) return;
      const elapsed = performance.now() - startedAt.current;
      startedAt.current = null;
      if (elapsed < SHOW_AFTER_MS) {
        delete root.dataset.navigation;
        return;
      }
      root.dataset.navigation = "done";
      hideTimer.current = setTimeout(() => {
        delete root.dataset.navigation;
        hideTimer.current = null;
      }, 450);
    };
    finishRef.current = finish;
    // Capture phase: next/link calls preventDefault() in its own handler, so
    // a bubbling listener would see every client navigation as cancelled.
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (anchor instanceof HTMLAnchorElement && isInternalNavigation(anchor)) start();
    };
    document.addEventListener("click", onClick, true);
    const onStart = () => {
      start();
      announce();
    };
    window.addEventListener(NAVIGATION_START_EVENT, onStart);
    window.addEventListener(NAVIGATION_END_EVENT, finish);
    return () => {
      document.removeEventListener("click", onClick, true);
      if (giveUpTimer.current !== null) clearTimeout(giveUpTimer.current);
      clearAnnouncement();
      window.removeEventListener(NAVIGATION_START_EVENT, onStart);
      window.removeEventListener(NAVIGATION_END_EVENT, finish);
    };
  }, []);

  // A new pathname without a route fallback on screen means the page is
  // already rendered (a prefetched or cached route).
  useEffect(() => {
    if (!document.querySelector("[data-route-loading]")) finishRef.current();
  }, [pathname]);

  return (
    <>
      <div className="navigation-progress" aria-hidden="true" />
      {/* Filled by the effect above; React never renders text into it. */}
      <span ref={statusRef} role="status" className="sr-only" />
    </>
  );
}
