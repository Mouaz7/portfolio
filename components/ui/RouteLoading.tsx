"use client";

import { useEffect, useSyncExternalStore } from "react";
import Header from "@/components/navigation/Header";
import {
  NAVIGATION_END_EVENT,
  NAVIGATION_START_EVENT,
} from "@/components/navigation/NavigationProgress";

/**
 * Route-level loading fallback. Headers are rendered by each page, so the
 * fallback draws its own to keep navigation in place while a slow page
 * resolves. The progress line at the top shows that the next page is on its
 * way; NavigationProgress, which stays in the page, also announces the wait
 * to screen readers when this fallback sends the start event.
 */
const subscribeNever = () => () => {};

export default function RouteLoading() {
  // The header is drawn only for a client navigation, where it keeps the
  // page frame in place. In the first server HTML the fallback is replaced
  // at once, so a second header there would only cost bytes and hydration.
  const afterHydration = useSyncExternalStore(subscribeNever, () => true, () => false);
  useEffect(() => {
    window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
    return () => {
      window.dispatchEvent(new Event(NAVIGATION_END_EVENT));
    };
  }, []);
  return (
    <div data-route-loading className="route-loading">
      {afterHydration ? <Header disableRouteTouch /> : null}
    </div>
  );
}
