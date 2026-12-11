import { act, render } from "@testing-library/react";
import * as navigation from "next/navigation";
import { NavigationExperienceProvider } from "@/components/navigation/NavigationExperienceProvider";

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

const usePathname = navigation.usePathname as jest.Mock;

function Page({ name }: { name: string }) {
  return (
    <main id="main-content" tabIndex={-1}>
      <a href="/next">{name}</a>
    </main>
  );
}

async function nextFrames(count = 2) {
  for (let index = 0; index < count; index += 1) {
    await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  }
}

describe("focus after client-side navigation", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("leaves focus alone on the first page load", async () => {
    usePathname.mockReturnValue("/");
    render(<NavigationExperienceProvider><Page name="Home" /></NavigationExperienceProvider>);
    await nextFrames();
    expect(document.activeElement).toBe(document.body);
  });

  it("moves focus to the new page's main landmark when the old link is gone", async () => {
    usePathname.mockReturnValue("/");
    const { rerender, getByRole } = render(
      <NavigationExperienceProvider><Page key="/" name="Home" /></NavigationExperienceProvider>,
    );
    getByRole("link").focus();

    usePathname.mockReturnValue("/skills");
    rerender(<NavigationExperienceProvider><Page key="/skills" name="Skills" /></NavigationExperienceProvider>);
    await nextFrames();

    expect(document.activeElement).toBe(document.getElementById("main-content"));
  });

  it("does not steal focus that is still on the page", async () => {
    usePathname.mockReturnValue("/");
    const { rerender, getByRole } = render(
      <NavigationExperienceProvider><Page name="Home" /></NavigationExperienceProvider>,
    );
    const link = getByRole("link");
    link.focus();

    usePathname.mockReturnValue("/skills");
    rerender(<NavigationExperienceProvider><Page name="Home" /></NavigationExperienceProvider>);
    await nextFrames();

    expect(document.activeElement).toBe(link);
  });
});
