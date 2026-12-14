"use client";

import { useEffect, useRef, useState } from "react";
import { EMAIL_MAX, MESSAGE_MAX, NAME_MAX } from "@/lib/contact/validate";
import { CONTACT_MAX_TOTAL_BYTES } from "@/lib/contact/file-policy";
import { useI18n } from "@/components/i18n/I18nProvider";
import { useContactFiles } from "./use-contact-files";

/** The same limit the server enforces (lib/contact/file-policy.ts), in MB. */
export const CONTACT_MAX_TOTAL_MB = CONTACT_MAX_TOTAL_BYTES / (1024 * 1024);

const CONTACT_DRAFT_KEY = "contact-draft";

type StoredDraft = { name: string; email: string; message: string };

function readContactDraft(): StoredDraft | null {
  try {
    const raw = window.sessionStorage.getItem(CONTACT_DRAFT_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const field = (key: keyof StoredDraft, max: number) => {
      const entry = (value as Record<string, unknown>)[key];
      return typeof entry === "string" ? entry.slice(0, max) : "";
    };
    return { name: field("name", NAME_MAX), email: field("email", EMAIL_MAX), message: field("message", MESSAGE_MAX) };
  } catch {
    return null;
  }
}

function writeContactDraft(draft: StoredDraft) {
  try {
    if (!draft.name && !draft.email && !draft.message) {
      window.sessionStorage.removeItem(CONTACT_DRAFT_KEY);
    } else {
      window.sessionStorage.setItem(CONTACT_DRAFT_KEY, JSON.stringify(draft));
    }
  } catch {
    // Storage can be full or disabled (private mode); the form still works.
  }
}

/**
 * What the visitor has typed and attached. The contact page renders a phone
 * and a wider form and shows one of them by CSS, so it keeps this state
 * itself and hands it to both: resizing across the breakpoint then shows the
 * same draft instead of an empty form.
 *
 * The fields start empty on the server and in the hydration render, and the
 * unsent draft of this tab is restored after mount, so the server HTML and
 * the first client render always match. Attachments are not kept.
 */
export function useContactDraft({ persist = true }: { persist?: boolean } = {}) {
  const { dictionary, format } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const files = useContactFiles(
    CONTACT_MAX_TOTAL_MB,
    (selected) => format(dictionary.contact.attachmentsTooLargeSelected, { size: CONTACT_MAX_TOTAL_MB, selected }),
  );

  const restoredRef = useRef(false);
  useEffect(() => {
    if (!persist) return;
    const draft = readContactDraft();
    restoredRef.current = true;
    if (!draft) return;
    setName((current) => current || draft.name);
    setEmail((current) => current || draft.email);
    setMessage((current) => current || draft.message);
  }, [persist]);

  useEffect(() => {
    if (!persist || !restoredRef.current) return;
    writeContactDraft({ name, email, message });
  }, [persist, name, email, message]);

  return { name, setName, email, setEmail, message, setMessage, ...files };
}

export type ContactDraft = ReturnType<typeof useContactDraft>;
