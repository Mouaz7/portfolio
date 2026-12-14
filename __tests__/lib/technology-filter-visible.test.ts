import { visibleProjectTechnologies } from "@/lib/projects/technology-filter";

const many = ["Java", "Spring Boot", "PostgreSQL", "React", "TypeScript", "Docker", "Vite", "Flyway", "JUnit", "Kubernetes", "Helm", "Git"];

describe("visibleProjectTechnologies", () => {
  it("keeps short lists whole, including one that is only one over the limit", () => {
    expect(visibleProjectTechnologies(["React", "Vite"])).toEqual({ shown: ["React", "Vite"], hidden: [] });
    expect(visibleProjectTechnologies(many.slice(0, 11)).hidden).toEqual([]);
  });

  it("summarises the rest of a long list", () => {
    const { shown, hidden } = visibleProjectTechnologies(many);
    expect(shown).toEqual(many.slice(0, 10));
    expect(hidden).toEqual(["Helm", "Git"]);
  });

  it("moves the filtered technology and its aliases to the front", () => {
    const { shown } = visibleProjectTechnologies(many, { highlight: ["helm"] });
    expect(shown[0]).toBe("Helm");
    expect(visibleProjectTechnologies(["Node.js", "Express", "PostgreSQL"], { highlight: ["SQL"] }).shown[0]).toBe("PostgreSQL");
  });

  it("moves search matches forward and ignores the all filter", () => {
    expect(visibleProjectTechnologies(many, { highlight: ["all", "kube"] }).shown[0]).toBe("Kubernetes");
    expect(visibleProjectTechnologies(many, { highlight: ["all", " "] }).shown).toEqual(many.slice(0, 10));
  });
});
