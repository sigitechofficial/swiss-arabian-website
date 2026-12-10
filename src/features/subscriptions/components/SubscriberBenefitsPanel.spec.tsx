import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SubscriberBenefitsCard } from "./SubscriberBenefitsPanel";
import type { SubscriberBenefitsView } from "../types/subscription.types";
import { sarText } from "@/test/money";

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

  it("free delivery shows its terms: minimum order and chosen products", () => {
    const { rerender } = render(
      <SubscriberBenefitsCard
        view={view({ isSubscriber: true, status: "ACTIVE" }, [
          { benefit: "FREE_DELIVERY", terms: { allProducts: true, minOrderAmount: "150.00", currencyCode: "SAR" } },
        ])}
        signupsOpen
      />,
    );
    expect(screen.getByText(`Free delivery on shop orders from ${sarText("150.00")}.`)).toBeTruthy();
    rerender(
      <SubscriberBenefitsCard
        view={view({ isSubscriber: true, status: "ACTIVE" }, [
          { benefit: "FREE_DELIVERY", terms: { allProducts: false, minOrderAmount: null, currencyCode: "SAR" } },
        ])}
        signupsOpen
      />,
    );
    expect(screen.getByText("Free delivery when your bag holds one of the selected products.")).toBeTruthy();
  });

  it("free samples show how many and from what amount", () => {
    const one = (terms: Record<string, unknown>) =>
      view({ isSubscriber: true, status: "ACTIVE" }, [{ benefit: "FREE_SAMPLES", terms }]);
    const { rerender } = render(<SubscriberBenefitsCard view={one({ quantity: 1, minOrderAmount: null, currencyCode: "QAR" })} signupsOpen />);
    expect(screen.getByText("A free sample with every shop order.")).toBeTruthy();
    rerender(<SubscriberBenefitsCard view={one({ quantity: 2, minOrderAmount: "50.00", currencyCode: "QAR" })} signupsOpen />);
    expect(screen.getByText("2 free samples with every shop order from QAR 50.00.")).toBeTruthy();
  });

  const birthdayBenefit = {
    benefit: "BIRTHDAY_COUPON" as const,
    terms: { discountType: "PERCENTAGE", discountValue: "15", minOrderAmount: "100.00", currencyCode: "SAR" },
  };

  it("names the birthday discount and its minimum", () => {
    render(<SubscriberBenefitsCard view={view({}, [birthdayBenefit])} signupsOpen />);
    expect(screen.getByText(/15% off one order from/)).toBeTruthy();
  });

  it("a subscriber sees their own birthday code while it works", () => {
    render(
      <SubscriberBenefitsCard
        view={{
          ...view({ isSubscriber: true, status: "ACTIVE" }, [birthdayBenefit]),
          birthday: { dateOfBirthSet: true, coupon: { code: "BDAY-7K3QM9XA", endsOn: "2027-04-11" } },
        }}
        signupsOpen
      />,
    );
    expect(screen.getByText("BDAY-7K3QM9XA")).toBeTruthy();
    expect(screen.getByText(/works until .*2027/)).toBeTruthy();
  });

  it("a subscriber without a date of birth is asked to add one", () => {
    render(
      <SubscriberBenefitsCard
        view={{
          ...view({ isSubscriber: true, status: "ACTIVE" }, [birthdayBenefit]),
          birthday: { dateOfBirthSet: false, coupon: null },
        }}
        signupsOpen
      />,
    );
    expect(screen.getByText("Add date of birth").closest("a")?.getAttribute("href")).toContain("/account/profile");
  });
});
