import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import KeyboardShortcuts from "@/components/navigation/KeyboardShortcuts";
import en from "@/lib/i18n/dictionaries/en";
import sv from "@/lib/i18n/dictionaries/sv";
import { isTypingTarget } from "@/lib/navigation/shortcuts";

const push = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

beforeEach(() => push.mockClear());

function renderShortcuts(locale: "en" | "sv" = "en") {
  return render(
    <I18nProvider locale={locale} dictionary={locale === "sv" ? sv : en}>
      <main>
        <input type="search" aria-label="search" />
        <textarea aria-label="message" />
      </main>
      <KeyboardShortcuts />
    </I18nProvider>,
  );
}

describe("KeyboardShortcuts", () => {
  it("opens a page with g then a letter, in the current locale", () => {
    renderShortcuts("sv");
    fireEvent.keyDown(document.body, { key: "g" });
    fireEvent.keyDown(document.body, { key: "p" });
    expect(push).toHaveBeenCalledWith("/sv/projects");
  });

  it("ignores keys typed into a field", () => {
    renderShortcuts();
    const textarea = screen.getByLabelText("message");
    fireEvent.keyDown(textarea, { key: "g" });
    fireEvent.keyDown(textarea, { key: "s" });
    expect(push).not.toHaveBeenCalled();
  });

  it("ignores shortcuts with a modifier key", () => {
    renderShortcuts();
    fireEvent.keyDown(document.body, { key: "g", ctrlKey: true });
    fireEvent.keyDown(document.body, { key: "s" });
    expect(push).not.toHaveBeenCalled();
  });

  it("lists the shortcuts on ?", () => {
    renderShortcuts();
    fireEvent.keyDown(document.body, { key: "?" });
    expect(screen.getByRole("heading", { name: en.shortcuts.title })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: en.shortcuts.close }));
    expect(screen.queryByRole("heading", { name: en.shortcuts.title })).toBeNull();
  });
});

describe("isTypingTarget", () => {
  it("treats text fields as typing and buttons as not", () => {
    const text = document.createElement("input");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    const button = document.createElement("button");
    expect(isTypingTarget(text)).toBe(true);
    expect(isTypingTarget(checkbox)).toBe(false);
    expect(isTypingTarget(button)).toBe(false);
    expect(isTypingTarget(document.createElement("textarea"))).toBe(true);
  });
});
