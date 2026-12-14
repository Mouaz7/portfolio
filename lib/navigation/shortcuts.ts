/** GitHub-style "g then key" navigation targets. */
export const GO_TO_ROUTES: Readonly<Record<string, string>> = {
  h: "/",
  s: "/skills",
  j: "/journey",
  p: "/projects",
  c: "/contact",
};

/** How long the second key of a "g x" sequence may follow the first. */
export const SEQUENCE_TIMEOUT_MS = 1200;

/** True when a key press belongs to text entry and must not trigger a shortcut. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = (target as HTMLInputElement).type;
  return !["button", "checkbox", "radio", "range", "reset", "submit", "color", "file", "image"].includes(type);
}
