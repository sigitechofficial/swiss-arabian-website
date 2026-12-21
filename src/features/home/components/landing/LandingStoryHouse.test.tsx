import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ brandCode: "SWISS_ARABIAN" }));
vi.mock("@/lib/storefront/brand", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/storefront/brand")>();
  return {
    ...actual,
    storefrontBrand: () => ({ host: "shop.test", configuredHost: "shop.test", brandCode: state.brandCode }),
  };
});
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

import { loadMessages } from "@/lib/i18n/messages";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { LandingStoryHouse } from "./LandingStory";

/** UAE-G1265: the built-in homepage's story is the brand's own (its configuration), never shared. */
describe("LandingStoryHouse", () => {
  afterEach(() => {
    cleanup();
    state.brandCode = "SWISS_ARABIAN";
  });

  async function renderFor(locale: "en" | "ar") {
    return render(
      <ShopLocaleProvider locale={locale as never} messages={await loadMessages(locale as never)}>
        <LandingStoryHouse />
      </ShopLocaleProvider>,
    );
  }

  it("Swiss Arabian tells its own story, in the page's language", async () => {
    await renderFor("ar");
    expect(screen.getByRole("heading", { name: "إرث يلتقي فيه عالمان" })).toBeInTheDocument();
    expect(screen.getByText(/بنت سويس أرابيان هويتها/)).toBeInTheDocument();
  });

  it("a brand with no story in its configuration shows none (Sapil never gets Swiss Arabian's)", async () => {
    state.brandCode = "SAPIL";
    const { container } = await renderFor("en");
    expect(container).toBeEmptyDOMElement();
  });
});
