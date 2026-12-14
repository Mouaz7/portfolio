"use client";

import { useScrollMemory } from "@/hooks/useScrollMemory";

/**
 * For server-rendered pages that scroll an inner box: keeps that box's
 * position for Back and Forward (hooks/useScrollMemory.ts). Renders nothing.
 */
export default function ScrollMemory({ selector }: { selector: string }) {
  useScrollMemory(() => document.querySelector<HTMLElement>(selector));
  return null;
}
