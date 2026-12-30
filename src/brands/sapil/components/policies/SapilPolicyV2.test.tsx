import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContentTokenValues } from "@/features/cms/utils/contentTokens";
import type { SitePage } from "@/features/site-pages/api/sitePages.service";
import { SapilPoliciesHub } from "./SapilPoliciesHub";
import { SapilPolicyV2 } from "./SapilPolicyV2";

const page = vi.hoisted(() => ({ locale: "en", tokens: {} as Record<string, string | null> }));
vi.mock("@/lib/seo/requestMarket", () => ({
  resolveRequestCatalogMarket: async () => ({ zoneCode: "QA", locale: page.locale }),
}));
vi.mock("@/features/cms/utils/serverContentTokens", () => ({ serverContentTokenValues: async () => page.tokens }));
vi.mock("@/features/site-pages/api/sitePages.service", () => ({ fetchMarketPolicies: async () => ({}) }));
vi.mock("./policyCare", () => ({ policyCare: async () => ({ phone: "+971 00", phoneUrl: "tel:0", emailUrl: "mailto:x" }) }));
vi.mock("./PolicyTrackForm", () => ({ PolicyTrackForm: () => null }));
vi.mock("@/components/layout/CookieSettingsLink", () => ({ CookieSettingsLink: () => null }));
vi.mock("@/lib/i18n/routeLocale", () => ({ routeLocale: async () => page.locale }));

const NONE: ContentTokenValues = {
  freeDeliveryThreshold: null,
  deliveryFee: null,
  deliveryDays: null,
  returnWindowDays: null,
  exchangeWindowDays: null,
  refundDays: null,
  cancelWindow: null,
};
const SET: ContentTokenValues = {
  freeDeliveryThreshold: "QAR 200",
  deliveryFee: "QAR 20",
  deliveryDays: "2–5",
  returnWindowDays: "14",
  exchangeWindowDays: "7",
  refundDays: "5–12",
  cancelWindow: "30 minutes",
};

async function text(policyType: "SHIPPING" | "REFUND" | "HUB"): Promise<string> {
  const node =
    policyType === "HUB"
      ? await SapilPoliciesHub()
      : await SapilPolicyV2({
          page: { title: "Policy", bodyHtml: "<p>Text</p>", updatedAt: null } as unknown as SitePage,
          policyType,
          policyPaths: {},
          locale: page.locale,
        } as never);
  return renderToStaticMarkup(node)
    .replace(/<[^>]+>/g, " ")
    .replace(/[\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ");
}

/** ST-56: Sapil's policy pages say the market's own numbers, and nothing the market has not set. */
describe.each(["en", "ar"])("Sapil's policy pages (%s)", (locale) => {
  beforeEach(() => {
    page.locale = locale;
  });

  it("a market with nothing set: no amount, currency, country or time is made up", async () => {
    page.tokens = NONE;
    const all = `${await text("SHIPPING")} ${await text("REFUND")} ${await text("HUB")}`;
    expect(all).not.toMatch(/AED|\b100\b|24|\b10\b|\b15\b/);
    expect(all).not.toMatch(/in the UAE|الإمارات/);
    expect(all).not.toMatch(/free delivery|delivery is free|ships free|توصيل مجاني|التوصيل مجاني/i);
    expect(all).not.toMatch(/\{\w+\}/);
  });

  it("the market's own values, each in its place", async () => {
    page.tokens = SET;
    const shipping = await text("SHIPPING");
    expect(shipping).toContain("QAR 200");
    expect(shipping).toContain("QAR 20 ");
    expect(shipping).toMatch(locale === "en" ? /2–5 working days/ : /2–5 أيام عمل/);
    const returns = await text("REFUND");
    expect(returns.match(/30 minutes/g)).toHaveLength(2);
    expect(returns.match(locale === "en" ? /5–12 working days/g : /5–12 يوم عمل/g)).toHaveLength(2);
    expect(await text("HUB")).toContain("QAR 200");
  });
});
