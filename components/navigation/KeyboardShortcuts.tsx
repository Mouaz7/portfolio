"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/i18n/I18nProvider";
import { localizedPath } from "@/lib/i18n/config";
import { GO_TO_ROUTES, isTypingTarget, SEQUENCE_TIMEOUT_MS } from "@/lib/navigation/shortcuts";
import { NAVIGATION_START_EVENT } from "./NavigationProgress";

/**
 * Keyboard shortcuts in GitHub style: "/" focuses the search field on the
 * page, "g" then h/s/j/p/c opens a page and "?" lists them. None of them fire
 * while the visitor is typing or holds a modifier key.
 */
export default function KeyboardShortcuts() {
  const router = useRouter();
  const { locale, dictionary } = useI18n();
  const copy = dictionary.shortcuts;
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let pendingGo = 0;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      // The help dialog is modal: it handles its own keys (Esc closes it), and
      // a "g s" pressed behind it would navigate with the dialog left open.
      if (dialogRef.current?.open) return;

      if (pendingGo && Date.now() - pendingGo < SEQUENCE_TIMEOUT_MS) {
        pendingGo = 0;
        const route = GO_TO_ROUTES[event.key.toLowerCase()];
        if (route) {
          event.preventDefault();
          const target = localizedPath(route, locale);
          if (target !== window.location.pathname) window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
          router.push(target);
        }
        return;
      }
      pendingGo = 0;

      // Lowercased so the sequence still works with Caps Lock on.
      if (event.key.toLowerCase() === "g") {
        pendingGo = Date.now();
        return;
      }
      if (event.key === "/") {
        const search = document.querySelector<HTMLInputElement>('main input[type="search"]');
        if (search && search.offsetParent !== null) {
          event.preventDefault();
          search.focus();
          search.select();
        }
        return;
      }
      if (event.key === "?") {
        event.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [router, locale]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal?.();
    if (!open && dialog.open) dialog.close?.();
  }, [open]);

  const rows: Array<[string[], string]> = [
    [["/"], copy.search],
    [["g", "h"], dictionary.nav.home],
    [["g", "s"], dictionary.nav.skills],
    [["g", "j"], dictionary.nav.journey],
    [["g", "p"], dictionary.nav.projects],
    [["g", "c"], dictionary.nav.contact],
    [["?"], copy.help],
  ];

  return (
    <dialog
      ref={dialogRef}
      className="keyboard-shortcuts"
      aria-labelledby="keyboard-shortcuts-title"
      onClose={() => setOpen(false)}
      onClick={(event) => {
        // A click on the backdrop (the dialog element itself) closes it.
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      {open && (
        <div className="keyboard-shortcuts-body">
          <div className="keyboard-shortcuts-head">
            <h2 id="keyboard-shortcuts-title">{copy.title}</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label={copy.close}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </button>
          </div>
          <dl>
            {rows.map(([keys, label]) => (
              <div key={keys.join("")}>
                <dt>{label}</dt>
                <dd dir="ltr">
                  {keys.map((key, index) => (
                    <span key={index}>
                      {index > 0 && <span className="keyboard-shortcuts-then"> {copy.then} </span>}
                      <kbd>{key}</kbd>
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </dialog>
  );
}
