"use client";

import { useEffect, useRef } from "react";

// The body never scrolls (app/layout.tsx), so pages that scroll an inner box
// lose their place on Back unless they keep it themselves.
const STORAGE_PREFIX = "scroll:";
// Back and Forward come in as popstate events before the page mounts. Only
// those navigations restore; following a link starts at the top as usual.
let poppedUrl: string | null = null;

function currentUrl() {
  return window.location.pathname + window.location.search;
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    poppedUrl = currentUrl();
  });
}

// The first page of a document loaded through Back or Forward (when the
// browser no longer had it cached) counts too, once.
let documentEntryChecked = false;

function cameBackToThisPage(url: string) {
  if (poppedUrl === url) {
    poppedUrl = null;
    return true;
  }
  if (documentEntryChecked) return false;
  documentEntryChecked = true;
  const entry = performance.getEntriesByType?.("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  if (entry?.type !== "back_forward") return false;
  const loaded = new URL(entry.name, window.location.href);
  return loaded.pathname + loaded.search === url;
}

type Saved = { top: number; context?: string };

function read(url: string): Saved | null {
  try {
    const value: unknown = JSON.parse(window.sessionStorage.getItem(STORAGE_PREFIX + url) ?? "null");
    if (!value || typeof value !== "object") return null;
    const top = (value as Saved).top;
    return typeof top === "number" && top > 0 ? (value as Saved) : null;
  } catch {
    return null;
  }
}

function write(url: string, saved: Saved) {
  try {
    if (saved.top > 0) {
      window.sessionStorage.setItem(STORAGE_PREFIX + url, JSON.stringify(saved));
    } else {
      window.sessionStorage.removeItem(STORAGE_PREFIX + url);
    }
  } catch {
    // Storage can be full or disabled; the page just starts at the top.
  }
}

/**
 * Keeps the scroll position of a page's own scroll box per URL for this tab
 * and puts it back when the visitor returns with Back or Forward.
 *
 * Scrolling only copies a number (a passive listener); storage is written
 * when the page goes away (unmount or pagehide). `context` names what the
 * box shows (the open project category, say): a position saved for other
 * content is not restored.
 */
export function useScrollMemory(
  getElement: () => HTMLElement | null,
  { enabled = true, context }: { enabled?: boolean; context?: string } = {},
) {
  const getElementRef = useRef(getElement);
  useEffect(() => {
    getElementRef.current = getElement;
  });
  const contextRef = useRef(context);
  useEffect(() => {
    contextRef.current = context;
  }, [context]);

  useEffect(() => {
    if (!enabled) return;
    const element = getElementRef.current();
    if (!element) return;
    const url = currentUrl();
    let top = element.scrollTop;
    let frame = 0;

    if (cameBackToThisPage(url)) {
      const saved = read(url);
      if (saved && saved.context === contextRef.current) {
        // Content that is still settling can be too short in the first
        // frame; try again for a couple of frames, then give up.
        let tries = 0;
        const restore = () => {
          element.scrollTop = saved.top;
          top = element.scrollTop;
          if (Math.abs(top - saved.top) > 1 && tries++ < 3) frame = requestAnimationFrame(restore);
        };
        restore();
      }
    }

    const onScroll = () => {
      top = element.scrollTop;
    };
    const save = () => write(url, { top, context: contextRef.current });
    element.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", save);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [enabled]);
}
