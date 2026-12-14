import { render, screen } from "@testing-library/react";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import NotFoundTerminal from "@/components/not-found/NotFoundTerminal";
import en from "@/lib/i18n/dictionaries/en";
import sv from "@/lib/i18n/dictionaries/sv";

let mockPathname = "/";
jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

describe("NotFoundTerminal", () => {
  it("prints the missing path and suggests the closest page", () => {
    mockPathname = "/sv/skils";
    render(
      <I18nProvider locale="sv" dictionary={sv}>
        <NotFoundTerminal />
      </I18nProvider>,
    );
    expect(screen.getByText(/did not match any files/)).toHaveTextContent("fatal: path '/skils' did not match any files");
    expect(screen.getByRole("link", { name: sv.nav.skills })).toHaveAttribute("href", "/sv/skills");
  });

  it("offers no suggestion when nothing is close", () => {
    mockPathname = "/wp-admin";
    render(
      <I18nProvider locale="en" dictionary={en}>
        <NotFoundTerminal />
      </I18nProvider>,
    );
    expect(screen.getByText(/did not match any files/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
