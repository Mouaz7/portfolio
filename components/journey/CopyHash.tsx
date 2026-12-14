// components/journey/CopyHash.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";

const MONO = '"Arabic In Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const COPIED_MS = 2000;

function CopyGlyph() {
  // GitHub's "copy" octicon.
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className="h-3 w-3 shrink-0 max-[675px]:h-2.5 max-[675px]:w-2.5">
      <path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z" />
      <path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z" />
    </svg>
  );
}

function CheckGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className="h-3 w-3 shrink-0 max-[675px]:h-2.5 max-[675px]:w-2.5">
      <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z" />
    </svg>
  );
}

/**
 * A commit hash chip that copies the full hash, like the copy button next to
 * a sha on GitHub. `label` is the visible text (phones show a shorter hash).
 * The copied state is announced through a polite live region.
 */
export default function CopyHash({
  hash,
  label = hash,
  compact = false,
}: {
  hash: string;
  label?: string;
  compact?: boolean;
}) {
  const { dictionary, format } = useI18n();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(hash);
    } catch {
      // Clipboard access can be blocked; the hash stays visible to select.
      return;
    }
    setCopied(true);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }

  // The accessible name repeats the visible hash, so speech and voice control
  // users can say what they see (WCAG 2.5.3); the full hash is still copied.
  const name = format(copied ? dictionary.journey.hashCopied : dictionary.journey.copyHash, { hash: label });
  return (
    <span className="inline-flex shrink-0">
      <button
        type="button"
        onClick={copy}
        aria-label={name}
        title={name}
        data-copied={copied ? "true" : undefined}
        className={[
          "journey-copy-hash inline-flex shrink-0 items-center rounded-[6px] border border-transparent transition-colors hover:border-[var(--surface-border)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--navigation-accent)]",
          compact ? "gap-0.5 px-0.5 py-[1px]" : "gap-1.5 px-1.5 py-[1px]",
        ].join(" ")}
        style={{
          fontFamily: MONO,
          background: "var(--surface-2)",
          color: copied ? "var(--navigation-accent)" : "var(--fg-70)",
        }}
      >
        <span dir="ltr">{label}</span>
        {/* Phones keep the row narrow: there the icon appears only as the
            "copied" tick. */}
        {copied ? <CheckGlyph /> : compact ? null : <CopyGlyph />}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? format(dictionary.journey.hashCopied, { hash }) : ""}
      </span>
    </span>
  );
}
