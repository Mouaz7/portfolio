/**
 * "3 days ago" for a repository's last update, the way GitHub's repository
 * list shows it.
 *
 * Pure on purpose: the caller passes `now`. The projects page passes the
 * server's render time, so the server HTML and the hydration render print the
 * same words (a browser clock would make React discard the server HTML when
 * the two land on either side of a unit boundary).
 */

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Largest unit first. A month is 30 days and a year 365, like GitHub's
// relative-time element; exact calendar maths adds nothing at this precision.
const UNITS: ReadonlyArray<readonly [Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * DAY],
  ["month", 30 * DAY],
  ["week", 7 * DAY],
  ["day", DAY],
  ["hour", HOUR],
  ["minute", MINUTE],
];

export interface RelativeTime {
  /** Zero or negative: how many `unit`s ago. */
  value: number;
  unit: Intl.RelativeTimeFormatUnit;
}

/** The largest whole unit between `then` and `now`, or "now" under a minute. */
export function relativeTimeBetween(thenMs: number, nowMs: number): RelativeTime {
  // A timestamp slightly ahead of the server clock reads as "now", not "in 2 minutes".
  const elapsed = Math.max(0, nowMs - thenMs);
  for (const [unit, size] of UNITS) {
    if (elapsed >= size) return { value: -Math.floor(elapsed / size), unit };
  }
  return { value: 0, unit: "second" };
}

/**
 * The time since `iso` in the language tagged `localeTag`, for example
 * "3 days ago", "yesterday" or "för 2 månader sedan". Null when `iso` is
 * missing or not a date.
 */
export function formatRelativeTime(
  iso: string | null | undefined,
  nowMs: number,
  localeTag: string,
): string | null {
  if (!iso) return null;
  const thenMs = Date.parse(iso);
  if (!Number.isFinite(thenMs) || !Number.isFinite(nowMs)) return null;
  const { value, unit } = relativeTimeBetween(thenMs, nowMs);
  // numeric: "auto" gives "yesterday" and "last week" instead of "1 day ago".
  return new Intl.RelativeTimeFormat(localeTag, { numeric: "auto" }).format(value, unit);
}

/**
 * The full date for a tooltip, in UTC so the server and every browser print
 * the same text whatever their time zone.
 */
export function formatAbsoluteDate(iso: string | null | undefined, localeTag: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(localeTag, { dateStyle: "medium", timeZone: "UTC" }).format(date);
}
