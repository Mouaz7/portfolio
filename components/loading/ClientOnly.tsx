"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => undefined;

/**
 * Renders its children only after hydration. Route skeletons use it so the
 * first page load never streams a skeleton next to the real page (React holds
 * the swap for a moment, and both would be in the document); in-app
 * navigation shows the skeleton at once.
 */
export default function ClientOnly({ children }: { children: ReactNode }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return hydrated ? children : null;
}
