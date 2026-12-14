"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import {
  NAVIGATION_END_EVENT,
  NAVIGATION_START_EVENT,
} from "@/components/navigation/NavigationProgress";

/**
 * Route-level loading fallback. The header stays and the progress line at the
 * top shows that the next page is on its way, so the fallback itself only
 * announces the wait to screen readers.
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
      <span className="sr-only" role="status" aria-live="polite">
        {dictionary.common.loading}
      </span>
    </div>
  );
}
