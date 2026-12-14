import {
  formatAbsoluteDate,
  formatRelativeTime,
  relativeTimeBetween,
} from "@/lib/projects/relative-time";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("relativeTimeBetween", () => {
  it.each([
    [0, { value: 0, unit: "second" }],
    [59_000, { value: 0, unit: "second" }],
    [MINUTE, { value: -1, unit: "minute" }],
    [59 * MINUTE, { value: -59, unit: "minute" }],
    [HOUR, { value: -1, unit: "hour" }],
    [23 * HOUR, { value: -23, unit: "hour" }],
    [DAY, { value: -1, unit: "day" }],
    [3 * DAY + 5 * HOUR, { value: -3, unit: "day" }],
    [7 * DAY, { value: -1, unit: "week" }],
    [29 * DAY, { value: -4, unit: "week" }],
    [30 * DAY, { value: -1, unit: "month" }],
    [200 * DAY, { value: -6, unit: "month" }],
    [365 * DAY, { value: -1, unit: "year" }],
    [800 * DAY, { value: -2, unit: "year" }],
  ])("picks the largest whole unit for %i ms", (elapsed, expected) => {
    expect(relativeTimeBetween(NOW - elapsed, NOW)).toEqual(expected);
  });

  it("reads a timestamp ahead of the clock as now", () => {
    expect(relativeTimeBetween(NOW + 5 * MINUTE, NOW)).toEqual({ value: 0, unit: "second" });
  });
});

describe("formatRelativeTime", () => {
  it.each([
    ["en-US", ago(3 * DAY), "3 days ago"],
    ["en-US", ago(DAY), "yesterday"],
    ["en-US", ago(10 * 1000), "now"],
    ["en-US", ago(60 * DAY), "2 months ago"],
    ["sv-SE", ago(3 * DAY), "för 3 dagar sedan"],
    ["sv-SE", ago(DAY), "i går"],
    ["ar-u-nu-latn", ago(3 * DAY), "قبل 3 أيام"],
  ])("formats in %s", (tag, iso, expected) => {
    expect(formatRelativeTime(iso, NOW, tag)).toBe(expected);
  });

  it("is the same for the same render time, whatever the real clock says", () => {
    const iso = ago(3 * DAY);
    const first = formatRelativeTime(iso, NOW, "en-US");
    jest.useFakeTimers().setSystemTime(NOW + 30 * DAY);
    try {
      expect(formatRelativeTime(iso, NOW, "en-US")).toBe(first);
    } finally {
      jest.useRealTimers();
    }
  });

  it.each([undefined, null, "", "not a date"])("returns null for %p", (value) => {
    expect(formatRelativeTime(value, NOW, "en-US")).toBeNull();
  });
});

describe("formatAbsoluteDate", () => {
  it("prints the UTC date so every time zone agrees", () => {
    expect(formatAbsoluteDate("2026-12-11T23:30:00Z", "en-US")).toBe("Dec 11, 2026");
  });

  it("returns null for a missing or invalid date", () => {
    expect(formatAbsoluteDate(undefined, "en-US")).toBeNull();
    expect(formatAbsoluteDate("nope", "en-US")).toBeNull();
  });
});
