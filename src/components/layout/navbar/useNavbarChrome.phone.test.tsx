import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNavbarChrome } from "./useNavbarChrome";

let path = "/collections/a";
vi.mock("next/navigation", () => ({ usePathname: () => path }));
vi.mock("@/hooks/useLanguageSwitch", () => ({ useLanguageSwitch: () => ({ languageId: "en", setLanguageId: vi.fn() }) }));
vi.mock("@/features/auth/components/SessionSwitch", () => ({ useSessionView: () => "signed-out" }));
vi.mock("@/providers/MarketProvider", () => ({
  useMarket: () => ({ marketId: "", setMarketId: vi.fn(), regionOptions: [], languageOptions: [] }),
}));

function Header() {
  const { headerRef } = useNavbarChrome();
  return (
    <header ref={headerRef} data-testid="header">
      <button type="button">menu</button>
    </header>
  );
}

function screenOf(kind: "phone" | "laptop") {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) => ({ matches: kind === "phone" && query.includes("767px"), addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
  );
}
function goTo(y: number, byShopper = true) {
  if (byShopper) window.dispatchEvent(new Event("touchmove"));
  Object.defineProperty(window, "scrollY", { configurable: true, value: y });
  act(() => void window.dispatchEvent(new Event("scroll")));
}

describe("the header on the way down the page", () => {
  beforeEach(() => {
    path = "/collections/a";
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((run) => {
      run(0);
      return 0;
    });
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(5000);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(105);
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
  });
  afterEach(() => {
    document.documentElement.removeAttribute("data-overlay-open");
    vi.restoreAllMocks();
  });
  const mount = () => {
    const view = render(<Header />);
    return { ...view, hidden: () => view.getByTestId("header").dataset.topbarHidden };
  };

  it("hides on a phone on the way down and shows on a small move up, not on a jump made by code", () => {
    screenOf("phone");
    const { hidden } = mount();
    goTo(90);
    expect(hidden()).toBe("false");
    goTo(400);
    expect(hidden()).toBe("true");
    goTo(388);
    expect(hidden()).toBe("false");
    fireEvent.click(window);
    goTo(2000, false);
    expect(hidden()).toBe("false");
  });

  it("does not take the rubber band at the page's end for a move up", () => {
    screenOf("phone");
    const { hidden } = mount();
    const end = 5000 - window.innerHeight;
    goTo(end);
    goTo(end + 69);
    goTo(end);
    expect(hidden()).toBe("true");
  });

  it("measures the page's end again when the phone is turned", () => {
    screenOf("phone");
    const size = { width: window.innerWidth, height: window.innerHeight };
    const turn = (width: number, height: number) => Object.assign(window, { innerWidth: width, innerHeight: height });
    turn(375, 667);
    const { hidden } = mount();
    turn(667, 375);
    goTo(4400);
    expect(hidden()).toBe("true");
    // Between the two ends (4333 upright, 4625 turned): a real move up.
    goTo(4380);
    expect(hidden()).toBe("false");
    turn(size.width, size.height);
  });

  it("comes back for a sheet and on a new page", async () => {
    screenOf("phone");
    const { hidden, rerender } = mount();
    goTo(400);
    expect(hidden()).toBe("true");
    await act(async () => document.documentElement.setAttribute("data-overlay-open", ""));
    expect(hidden()).toBe("false");
    await act(async () => document.documentElement.removeAttribute("data-overlay-open"));
    goTo(800);
    expect(hidden()).toBe("true");
    path = "/collections/b";
    rerender(<Header />);
    expect(hidden()).toBe("false");
  });

  it("comes back for the keyboard's focus, until the next swipe", () => {
    screenOf("phone");
    const { hidden, getByText } = mount();
    goTo(400);
    const button = getByText("menu");
    vi.spyOn(button, "matches").mockReturnValue(true);
    // The swipe is over.
    fireEvent.click(window);
    act(() => button.focus());
    expect(hidden()).toBe("false");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown" }));
    goTo(900, false);
    expect(hidden()).toBe("false");
    // As after closing the menu, which gives the focus back to its button.
    goTo(1300);
    expect(hidden()).toBe("true");
    act(() => void window.dispatchEvent(new Event("resize")));
    expect(hidden()).toBe("true");
  });

  it("keeps the wider screens' rule: 8px in one step either way, from 48px down", () => {
    screenOf("laptop");
    const { hidden } = mount();
    goTo(60, false);
    expect(hidden()).toBe("true");
    goTo(50, false);
    expect(hidden()).toBe("false");
  });
});
