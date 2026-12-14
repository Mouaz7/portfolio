"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import Header from "@/components/navigation/Header";
import {
  NAVIGATION_END_EVENT,
  NAVIGATION_START_EVENT,
} from "@/components/navigation/NavigationProgress";

/**
 * Route-level loading fallback. Headers are rendered by each page, so the
 * fallback draws its own to keep navigation in place while a slow page
 * resolves. The progress line at the top shows that the next page is on its
 * way, so the rest of the fallback only announces the wait to screen readers.
 */
export default function RouteLoading() {
  const { dictionary } = useI18n();
  useEffect(() => {
    window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
    return () => {
      window.dispatchEvent(new Event(NAVIGATION_END_EVENT));
    };
  }, []);
  return (
    <div data-route-loading className="route-loading">
      <Header disableRouteTouch />
      <span className="sr-only" role="status" aria-live="polite">
        {dictionary.common.loading}
      </span>
    </div>
  );
}
