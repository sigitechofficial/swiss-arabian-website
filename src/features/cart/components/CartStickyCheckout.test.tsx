import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartStickyCheckout } from "./CartStickyCheckout";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string) => key,
}));

/** C89: on a phone "Proceed to checkout" was about 800 px down the bag, with nothing pinned. */
describe("CartStickyCheckout (C89)", () => {
  let report: (visible: boolean) => void = () => undefined;

  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query === "(max-width: 860px)",
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(
          callback: (entries: Array<{ isIntersecting: boolean }>) => void,
        ) {
          report = (visible) => callback([{ isIntersecting: visible }]);
        }
        observe() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.style.removeProperty("--sa-bottom-bar");
  });

  function renderBar(onCheckout = vi.fn()) {
    const summaryButtonRef = createRef<HTMLButtonElement>();
    const view = render(
      <>
        <button ref={summaryButtonRef}>summary</button>
        <CartStickyCheckout
          total={240}
          currency="AED"
          label="Proceed to checkout"
          disabled={false}
          onCheckout={onCheckout}
          summaryButtonRef={summaryButtonRef}
        />
      </>,
    );
    return { ...view, onCheckout };
  }

  it("pins the total and checkout to the bottom while the summary's button is off screen", () => {
    const { container, onCheckout } = renderBar();
    act(() => report(false));
    const bar = container.querySelector("[data-cart-sticky-checkout]");
    expect(bar?.textContent).toContain("240");
    expect(
      document.documentElement.style.getPropertyValue("--sa-bottom-bar"),
    ).toBe("76px");
    screen.getAllByRole("button", { name: /Proceed to checkout/ })[0]?.click();
    expect(onCheckout).toHaveBeenCalledOnce();
  });

  it("goes away once the summary's own button is in view, so only one shows", () => {
    const { container } = renderBar();
    act(() => report(false));
    act(() => report(true));
    expect(container.querySelector("[data-cart-sticky-checkout]")).toBeNull();
    expect(
      document.documentElement.style.getPropertyValue("--sa-bottom-bar"),
    ).toBe("");
  });
});
