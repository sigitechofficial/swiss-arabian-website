import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTranslator, englishTranslator } from "@/lib/i18n/messages";
import ar from "@/messages/ar.json";
import type { SubscriptionAudience } from "@/features/subscriptions/types/subscription.types";
import {
  confirmTestMarket,
  resetTestMarket,
  testSubscriptionSettings,
} from "@/features/subscriptions/testing/subscriptionMarket";
import { CmsSubscriptionPlans, toLandingPlanCards } from "./CmsSubscriptionPlans";
import { aed } from "@/test/money";

const api = vi.hoisted(() => ({
  getSubscriptionSettings: vi.fn(),
  listSubscriptionPlans: vi.fn(),
}));
const feature = vi.hoisted(() => ({ on: true }));

vi.mock("@/features/subscriptions/api/subscription.api", () => api);
vi.mock("@/lib/brand/features", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/brand/features")>()),
  brandFeatureEnabled: () => feature.on,
}));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const plan = {
  planCode: "MONTHLY_65",
  name: "Monthly",
  description: "From the plan",
  amount: "65.00",
  shippingMode: "EXTRA_FIXED" as const,
  shippingAmount: "10.00",
  monthlyTotal: "75.00",
  currencyCode: "AED",
  intervalUnit: "MONTH",
  intervalCount: 1,
  versionNumber: 1,
  publishedAt: "2026-10-19T00:00:00.000Z",
  surpriseAudiences: ["MEN", "WOMEN"] as SubscriptionAudience[],
};

function renderSection(data = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CmsSubscriptionPlans data={data} />
    </QueryClientProvider>,
  );
}

describe("CMS subscription plans section", () => {
  beforeEach(() => {
    feature.on = true;
    api.getSubscriptionSettings.mockReset();
    api.listSubscriptionPlans.mockReset();
    api.getSubscriptionSettings.mockResolvedValue(testSubscriptionSettings());
    api.listSubscriptionPlans.mockResolvedValue([plan]);
    confirmTestMarket();
  });

  afterEach(() => {
    cleanup();
    resetTestMarket();
  });

  it("shows the live monthly total, the programme name and the editor's wording by plan code", async () => {
    renderSection({ plans: [{ id: "MONTHLY_65", benefits: ["Free atomizer"], ctaLabel: "Join now" }] });
    expect(await screen.findByText(`${aed("75.00")}`)).toBeInTheDocument();
    expect(screen.getByText("Scent Club")).toBeInTheDocument();
    expect(screen.getByText("Free atomizer")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Join now" })).toHaveAttribute("href", "/subscriptions/MONTHLY_65");
    expect(screen.getByText("/month")).toBeInTheDocument();
  });

  it("renders nothing when the market's subscription setting is off", async () => {
    api.getSubscriptionSettings.mockResolvedValue(testSubscriptionSettings({ enabled: false }));
    const { container } = renderSection();
    await waitFor(() => expect(api.getSubscriptionSettings).toHaveBeenCalled());
    expect(api.listSubscriptionPlans).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing and asks nothing in a build without the subscription storefront", () => {
    feature.on = false;
    const { container } = renderSection();
    expect(container).toBeEmptyDOMElement();
    expect(api.getSubscriptionSettings).not.toHaveBeenCalled();
  });

  it("words cards from messages in the page's language", () => {
    const arabic = createTranslator("ar", ar);
    const [card] = toLandingPlanCards([plan, { ...plan, planCode: "B" }, { ...plan, planCode: "C" }], arabic).slice(1);
    expect(card?.badgeLabel).toBe(ar["landing.plans.popular"]);
    expect(card?.ctaLabel).toBe(ar["landing.plans.start"]);
    expect(card?.billingIntervalLabel).toBe(ar["landing.plans.perMonth"]);
    expect(toLandingPlanCards([{ ...plan, monthlyTotal: undefined }], englishTranslator)).toEqual([]);
  });
});
