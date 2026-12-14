import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PaymentFormLoading, PaymentOptionsLoading } from "./PaymentFormLoading";

/**
 * C120 (owner, 2026-12-14): a payment form that is loading shows that it is working (a spinner
 * beside the words) and where (the shape of what comes), in both brands.
 */
describe("PaymentFormLoading", () => {
  it("announces what is loading once, with a spinner the screen reader skips", () => {
    render(<PaymentFormLoading kind="card" label="Loading secure card form…" />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Loading secure card form…");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status.querySelector(".motion-safe\\:animate-spin")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows the card fields' shape for a card form", () => {
    const { container } = render(<PaymentFormLoading kind="card" label="Loading" />);
    expect(container.querySelectorAll(".h-\\[3rem\\]")).toHaveLength(4);
  });

  it("shows the wallet's own button (Apple black, Google white) at the brand's button height", () => {
    const apple = render(<PaymentFormLoading kind="apple_pay" label="Loading Apple Pay…" buttonHeight={50} />);
    const appleButton = apple.container.querySelector("[style]") as HTMLElement;
    expect(appleButton.style.height).toBe("50px");
    expect(appleButton.className).toContain("#1d1d1f");
    apple.unmount();
    const google = render(<PaymentFormLoading kind="google_pay" label="Loading Google Pay…" />);
    const googleButton = google.container.querySelector("[style]") as HTMLElement;
    expect(googleButton.style.height).toBe("48px");
    expect(googleButton.className).toContain("border-[#dadce0]");
  });

  it("stays still when the shopper asks for less motion (the shapes and words stay)", () => {
    const { container } = render(<PaymentFormLoading kind="card" label="Loading" palette="sapil" />);
    for (const shape of container.querySelectorAll(".animate-mega-shimmer")) {
      expect(shape.className).toContain("motion-reduce:animate-none");
    }
    expect(container.querySelector(".animate-spin:not(.motion-safe\\:animate-spin)")).toBeNull();
  });
});

describe("PaymentOptionsLoading", () => {
  it("shows the list's shape; inside a box that already announces, it does not announce again", () => {
    const { container, rerender } = render(<PaymentOptionsLoading label="Loading payment options…" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading payment options…");
    expect(container.querySelectorAll(".h-14")).toHaveLength(3);
    rerender(<PaymentOptionsLoading label="Loading payment options…" announce={false} />);
    expect(screen.queryByRole("status")).toBeNull();
  });
});
