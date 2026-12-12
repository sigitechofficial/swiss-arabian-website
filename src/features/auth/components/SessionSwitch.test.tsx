import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SessionSwitch } from "./SessionSwitch";

const draw = (view: "signed-in" | "signed-out" | null) =>
  render(<SessionSwitch view={view} signedIn={<a href="#account">Account</a>} signedOut={<a href="#sign-in">Sign in</a>} />);

describe("SessionSwitch", () => {
  afterEach(cleanup);

  it("draws only the matching link once the session is known", () => {
    draw("signed-in");
    expect(screen.getByText("Account")).toBeTruthy();
    expect(screen.queryByText("Sign in")).toBeNull();
    cleanup();
    draw("signed-out");
    expect(screen.getByText("Sign in")).toBeTruthy();
    expect(screen.queryByText("Account")).toBeNull();
  });

  it("draws both before (server HTML, first client render): the page's signed-in mark shows one", () => {
    const { container } = draw(null);
    expect(container.innerHTML).toBe(
      '<span class="contents signed-in:hidden" data-session-view="signed-out"><a href="#sign-in">Sign in</a></span>' +
        '<span class="hidden signed-in:contents" data-session-view="signed-in"><a href="#account">Account</a></span>',
    );
  });
});
