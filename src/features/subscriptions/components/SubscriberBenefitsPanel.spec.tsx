import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SubscriberBenefitsCard } from "./SubscriberBenefitsPanel";
import type { SubscriberBenefitsView } from "../types/subscription.types";

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

function view(over: Partial<SubscriberBenefitsView["subscriber"]>, benefits: SubscriberBenefitsView["benefits"] = []): SubscriberBenefitsView {
  return {
    zoneCode: "KSA",
    subscriber: { isSubscriber: false, status: "NONE", plans: [], since: null, ...over },
    benefits,
  };
}

const freeDelivery = { benefit: "FREE_DELIVERY" as const, terms: {} };

describe("subscriber benefits card", () => {
  afterEach(() => cleanup());

  it("a subscriber sees the badge, since when, and the market's benefits", () => {
    render(
      <SubscriberBenefitsCard
        view={view({ isSubscriber: true, status: "ACTIVE", since: "2026-08-15T10:00:00.000Z" }, [freeDelivery])}
        signupsOpen
      />,
    );
    expect(screen.getByRole("heading", { name: "Your subscriber benefits" })).toBeTruthy();
    expect(screen.getByText("Subscriber")).toBeTruthy();
    expect(screen.getByText(/Subscriber since/)).toBeTruthy();
    expect(screen.getByText("Free delivery")).toBeTruthy();
    // A subscriber is never asked to join.
    expect(screen.queryByText("See subscription plans")).toBeNull();
  });

  it("a subscriber in a market without benefits yet is told they will come", () => {
    render(<SubscriberBenefitsCard view={view({ isSubscriber: true, status: "ACTIVE" })} signupsOpen={false} />);
    expect(screen.getByText(/will show here as soon as they start/)).toBeTruthy();
  });

  it("a paused subscriber is told the benefits come back on resume", () => {
    render(<SubscriberBenefitsCard view={view({ status: "PAUSED" }, [freeDelivery])} signupsOpen />);
    expect(screen.getByRole("heading", { name: "Your benefits are on hold" })).toBeTruthy();
    expect(screen.queryByText("See subscription plans")).toBeNull();
  });

  it("others see what subscribers get, with the plans link only while sign-ups are open", () => {
    const { rerender } = render(<SubscriberBenefitsCard view={view({}, [freeDelivery])} signupsOpen />);
    expect(screen.getByRole("heading", { name: "What subscribers get" })).toBeTruthy();
    expect(screen.getByText("See subscription plans").closest("a")?.getAttribute("href")).toContain("/subscriptions");
    rerender(<SubscriberBenefitsCard view={view({}, [freeDelivery])} signupsOpen={false} />);
    expect(screen.queryByText("See subscription plans")).toBeNull();
  });

  it("shows nothing to a non-subscriber when the market has no benefits", () => {
    const { container } = render(<SubscriberBenefitsCard view={view({ status: "CANCELLED" })} signupsOpen />);
    expect(container.innerHTML).toBe("");
  });
});
