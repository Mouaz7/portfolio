import {
  deriveGraph,
  fmtMonthYear,
  fmtRange,
  journeyIconForOrg,
  parseOrg,
  type JourneyItem,
} from "@/lib/journey/deriveGitGraph";

const NOW = Date.UTC(2026, 11, 11);

function item(id: string, title: string, extra: Partial<JourneyItem> = {}): JourneyItem {
  return { id, title, description: "", ...extra };
}

describe("parseOrg", () => {
  it("splits on the last spaced dash", () => {
    expect(parseOrg("Full-Stack Intern – Pong Pal – Softhouse")).toEqual({
      subject: "Full-Stack Intern – Pong Pal",
      org: "Softhouse",
    });
    expect(parseOrg("Mentor - BTH")).toEqual({ subject: "Mentor", org: "BTH" });
  });

  it("keeps unspaced hyphens in the subject", () => {
    expect(parseOrg("Full-Stack")).toEqual({ subject: "Full-Stack", org: "Full-Stack" });
  });
});

describe("journeyIconForOrg", () => {
  it("maps known organisations to their logos", () => {
    expect(journeyIconForOrg("BTH")).toBe("/journey/bth-logo.webp");
    expect(journeyIconForOrg(" Softhouse ")).toBe("/journey/softhouse.webp");
    expect(journeyIconForOrg("Unknown Org")).toBeUndefined();
  });
});

describe("date formatting", () => {
  it("formats calendar months in UTC", () => {
    expect(fmtMonthYear("2026-06-01")).toBe("Jun 2026");
    expect(fmtMonthYear("not a date")).toBe("");
    expect(fmtMonthYear(null)).toBe("");
  });

  it("uses the present label for open ranges", () => {
    expect(fmtRange("2023-08-01", "2026-06-01")).toBe("Aug 2023 → Jun 2026");
    expect(fmtRange("2026-01-01", null, "en-US", "Now")).toBe("Jan 2026 → Now");
    expect(fmtRange(undefined, "2026-06-01")).toBe("Jun 2026");
    expect(fmtRange("2023-08-01", "2026-06-01", "ar")).toContain(" ← ");
  });
});

describe("deriveGraph", () => {
  const items: JourneyItem[] = [
    item("a", "B.Sc. Software Engineering – BTH", { from: "2023-08-01", to: "2026-06-01" }),
    item("b", "Intern – Softhouse", { from: "2025-01-01", to: "2025-05-01", brand: "#e07a2f" }),
    item("c", "Mentor – BTH", { from: "2025-09-01", to: "2026-06-01" }),
    item("d", "M.Sc. Software Engineering – BTH", { from: "2026-08-01", to: "2028-06-01" }),
  ];

  it("puts the organisation with most commits on the trunk", () => {
    const model = deriveGraph(items, NOW);
    expect(model.branches.map((b) => [b.slug, b.lane, b.isTrunk, b.ref])).toEqual([
      ["bth", 0, true, "bth/main"],
      ["softhouse", 1, false, "softhouse"],
    ]);
    expect(model.laneCount).toBe(2);
    expect(model.branches[0]).toMatchObject({ firstRow: 0, lastRow: 3 });
    expect(model.branches[1]).toMatchObject({ firstRow: 1, lastRow: 1, color: "#e07a2f" });
  });

  it("breaks ties by the earliest start", () => {
    const model = deriveGraph([
      item("x", "Role – Later", { from: "2025-01-01" }),
      item("y", "Role – Earlier", { from: "2020-01-01" }),
    ], NOW);
    expect(model.branches[0].slug).toBe("earlier");
  });

  it("derives type, status, icon and a stable hash for each commit", () => {
    const first = deriveGraph(items, NOW);
    const second = deriveGraph(items, NOW);
    expect(first.commits.map((c) => c.hash)).toEqual(second.commits.map((c) => c.hash));
    for (const commit of first.commits) expect(commit.hash).toMatch(/^[0-9a-f]{7}$/);
    expect(new Set(first.commits.map((c) => c.hash)).size).toBe(items.length);

    expect(first.commits.map((c) => c.type)).toEqual(["edu", "feat", "feat", "edu"]);
    expect(first.commits.map((c) => c.status)).toEqual(["verified", "verified", "verified", "head"]);
    expect(first.commits[1]).toMatchObject({ subject: "Intern", org: "Softhouse", lane: 1, icon: "/journey/softhouse.webp" });
  });

  it("treats open-ended items as HEAD and unparseable end dates as verified", () => {
    const model = deriveGraph([
      item("o", "Role – Org", { from: "2026-01-01", to: null }),
      item("p", "Role – Org", { from: "2026-01-01", to: "someday" }),
    ], NOW);
    expect(model.commits.map((c) => c.status)).toEqual(["head", "verified"]);
  });

  it("reports the latest date that has already happened", () => {
    const model = deriveGraph(items, NOW);
    expect(model.stats).toEqual({
      commits: 4,
      branches: 2,
      updated: new Date("2026-08-01").toISOString(),
    });
    expect(deriveGraph([], NOW).stats).toEqual({ commits: 0, branches: 0, updated: null });
  });

  it("keeps extra lanes inside the two brand hues", () => {
    const model = deriveGraph([
      item("1", "A – One"), item("2", "A – One"),
      item("3", "B – Two"), item("4", "C – Three"),
    ], NOW);
    expect(model.branches.map((b) => b.color)).toEqual([
      "var(--accent)",
      "var(--accent-2)",
      expect.stringContaining("var(--accent-rgb)"),
    ]);
  });
});
