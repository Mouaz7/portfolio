import { fireEvent, render, screen } from "@/tests/test-utils";
import StateBlock from "@/components/ui/StateBlock";

describe("StateBlock", () => {
  it("announces an error and runs its action", () => {
    const retry = jest.fn();
    render(<StateBlock tone="error" title="Could not load." action={{ label: "Retry", onClick: retry }} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Could not load.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("renders an empty state as a heading with an explanation and no alert", () => {
    const { container } = render(
      <StateBlock headingLevel={2} title="Nothing here" body="Check back later." />,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Nothing here" })).toBeInTheDocument();
    expect(screen.getByText("Check back later.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(container.querySelector("[data-state-block='empty']")).not.toHaveAttribute("data-compact");
  });

  it("has a compact variant for a list without matches", () => {
    const { container } = render(<StateBlock compact icon="search" title="No matches" style={{ gridColumn: "1 / -1" }} />);
    const block = container.querySelector("[data-state-block]");
    expect(block).toHaveAttribute("data-compact", "true");
    expect(block).toHaveStyle({ gridColumn: "1 / -1" });
    expect(screen.getByText("No matches").tagName).toBe("P");
  });
});
