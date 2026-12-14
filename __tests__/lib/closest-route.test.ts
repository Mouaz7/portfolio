import { closestRoute } from "@/lib/navigation/closest-route";

describe("closestRoute", () => {
  it.each([
    ["/skils", "/skills"],
    ["/Projcts", "/projects"],
    ["/journy/2025", "/journey"],
    ["/contakt", "/contact"],
    ["/privcy", "/privacy"],
  ])("matches %s to %s", (path, route) => {
    expect(closestRoute(path)).toBe(route);
  });

  it.each(["/", "/wp-admin", "/x", `/${"a".repeat(80)}`])("finds nothing close for %s", (path) => {
    expect(closestRoute(path)).toBeNull();
  });
});
