import { act, render, screen } from "@/tests/test-utils";
import NavigationProgress, {
  NAVIGATION_END_EVENT,
  NAVIGATION_START_EVENT,
} from "@/components/navigation/NavigationProgress";

jest.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("NavigationProgress announcement", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("keeps an empty status region in the page and fills it during a slow navigation", () => {
    render(<NavigationProgress />);
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();

    act(() => {
      window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
    });
    // A navigation that finishes at once is not announced.
    expect(status).toBeEmptyDOMElement();
    act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(status).toHaveTextContent("Loading");
    // The same element, so screen readers hear the change.
    expect(screen.getByRole("status")).toBe(status);

    act(() => {
      window.dispatchEvent(new Event(NAVIGATION_END_EVENT));
    });
    expect(status).toBeEmptyDOMElement();
  });

  it("says nothing when the navigation ends before the delay", () => {
    render(<NavigationProgress />);
    const status = screen.getByRole("status");
    act(() => {
      window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
      window.dispatchEvent(new Event(NAVIGATION_END_EVENT));
      jest.advanceTimersByTime(500);
    });
    expect(status).toBeEmptyDOMElement();
  });
});
