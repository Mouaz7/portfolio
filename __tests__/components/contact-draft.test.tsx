import { fireEvent, render, waitFor } from "@/tests/test-utils";
import ContactPage from "@/app/contact/contact-page";

jest.mock("@/components/navigation/Header", () => ({
  __esModule: true,
  default: () => <header data-testid="header" />,
}));

jest.mock("@/components/navigation/Footer", () => ({
  __esModule: true,
  default: () => <footer data-testid="footer" />,
}));

jest.mock("@/components/contact/photo-social-container", () => ({
  __esModule: true,
  default: () => <section data-testid="portrait" />,
}));

describe("contact form draft", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    global.fetch = jest.fn() as typeof fetch;
  });

  it("restores an unsent draft after the page is opened again", async () => {
    const first = render(<ContactPage initialLinks={[]} />);
    const name = first.container.querySelector<HTMLInputElement>("#contact-mobile-name")!;
    const message = first.container.querySelector<HTMLTextAreaElement>("#contact-mobile-message")!;
    fireEvent.change(name, { target: { value: "Ada" } });
    fireEvent.change(message, { target: { value: "Hello there" } });
    await waitFor(() => expect(window.sessionStorage.getItem("contact-draft")).toContain("Hello there"));
    first.unmount();

    const second = render(<ContactPage initialLinks={[]} />);
    await waitFor(() =>
      expect(second.container.querySelector<HTMLInputElement>("#contact-mobile-name")).toHaveValue("Ada"),
    );
    expect(second.container.querySelector("#contact-mobile-message")).toHaveValue("Hello there");
  });

  it("forgets the draft when every field is empty", async () => {
    window.sessionStorage.setItem("contact-draft", JSON.stringify({ name: "Ada", email: "", message: "" }));
    const { container } = render(<ContactPage initialLinks={[]} />);
    const name = container.querySelector<HTMLInputElement>("#contact-mobile-name")!;
    await waitFor(() => expect(name).toHaveValue("Ada"));
    fireEvent.change(name, { target: { value: "" } });
    await waitFor(() => expect(window.sessionStorage.getItem("contact-draft")).toBeNull());
  });

  it("shares one draft between the phone and the wider form", () => {
    const { container } = render(<ContactPage initialLinks={[]} />);
    fireEvent.change(container.querySelector("#contact-desktop-name")!, { target: { value: "Ada" } });
    fireEvent.change(container.querySelector("#contact-desktop-message")!, { target: { value: "Hello there" } });
    // Resizing across the breakpoint swaps which form is shown.
    expect(container.querySelector("#contact-mobile-name")).toHaveValue("Ada");
    expect(container.querySelector("#contact-mobile-message")).toHaveValue("Hello there");
  });

  it("ignores a malformed draft", () => {
    window.sessionStorage.setItem("contact-draft", "{not json");
    const { container } = render(<ContactPage initialLinks={[]} />);
    expect(container.querySelector("#contact-mobile-name")).toHaveValue("");
  });
});
