import { themeInitScript } from "@/lib/security/inline-scripts.cjs";

type Listener = (event: { matches: boolean }) => void;

function mockSystemTheme(dark: boolean) {
  const listeners: Listener[] = [];
  window.matchMedia = jest.fn().mockReturnValue({
    matches: dark,
    addEventListener: (_: string, listener: Listener) => listeners.push(listener),
  }) as unknown as typeof window.matchMedia;
  return (nextDark: boolean) => listeners.forEach((listener) => listener({ matches: nextDark }));
}

function runScript() {
  new Function(themeInitScript)();
}

describe("theme init script", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
    document.head.innerHTML = "";
  });

  it("follows a dark system setting on the first visit", () => {
    mockSystemTheme(true);
    runScript();
    expect(document.documentElement.classList.contains("light")).toBe(false);
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute("content", "#0a0b10");
  });

  it("follows a light system setting on the first visit", () => {
    mockSystemTheme(false);
    runScript();
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });

  it("keeps a saved choice over the system setting", () => {
    localStorage.setItem("theme", "light");
    mockSystemTheme(true);
    runScript();
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });

  it("tracks system changes until the visitor picks a theme", () => {
    const change = mockSystemTheme(false);
    runScript();
    change(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);
    localStorage.setItem("theme", "dark");
    change(false);
    expect(document.documentElement.classList.contains("light")).toBe(false);
  });
});
