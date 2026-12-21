import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ brandCode: "SWISS_ARABIAN" }));
vi.mock("@/lib/storefront/brand", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/storefront/brand")>();
  return {
    ...actual,
    storefrontBrand: () => ({ host: "shop.test", configuredHost: "shop.test", brandCode: state.brandCode }),
  };
});

import { brandDisplayName } from "@/lib/brand";
import { createTranslator, getTranslator, loadMessages } from "./messages";
import { ShopLocaleProvider } from "./ShopLocaleProvider";
import { useShopCopy } from "./useShopCopy";

/**
 * UAE-G1265: `{brand}` is the brand of the page it is shown on, in the page's language, from both
 * the server's and the browser's translator; shared wording never names a brand itself.
 */
describe("the brand's name in each language", () => {
  afterEach(() => {
    state.brandCode = "SWISS_ARABIAN";
  });

  it.each([
    ["SWISS_ARABIAN", "en", "Swiss Arabian"],
    ["SWISS_ARABIAN", "ar", "سويس أرابيان"],
    ["SWISS_ARABIAN", "fr", "Swiss Arabian"],
    ["SAPIL", "en", "Sapil"],
    ["SAPIL", "ar", "سابيل"],
    ["SAPIL", "fr", "Sapil"],
  ])("%s in %s is %s", (brandCode, locale, name) => {
    state.brandCode = brandCode;
    expect(brandDisplayName(locale)).toBe(name);
  });

  it("a language the brand has no name for gets the brand's default name, never another brand's", () => {
    state.brandCode = "SAPIL";
    expect(brandDisplayName("de")).toBe("Sapil");
    state.brandCode = "SWISS_ARABIAN";
    expect(brandDisplayName("de")).toBe("Swiss Arabian");
  });
});

describe("translators fill {brand}", () => {
  it("with the name they are given; a value the caller passes wins", () => {
    const t = createTranslator("en", { greeting: "Welcome to {brand}" } as never, "Sapil");
    expect(t("greeting" as never)).toBe("Welcome to Sapil");
    expect(t("greeting" as never, { brand: "Other" })).toBe("Welcome to Other");
  });

  it.each([
    ["SAPIL", "en", "Sapil never stores your full card number"],
    ["SAPIL", "ar", "سابيل"],
    ["SWISS_ARABIAN", "en", "Swiss Arabian never stores your full card number"],
  ])("server: the %s page (%s) names its own brand", async (brandCode, locale, expected) => {
    state.brandCode = brandCode;
    const t = await getTranslator(locale as never, "shop.test");
    const note = t("payments.secureNote");
    expect(note).toContain(expected);
    expect(note).not.toContain("{brand}");
    if (brandCode === "SAPIL") {
      expect(note).not.toContain("Swiss Arabian");
      expect(note).not.toContain("سويس أرابيان");
    }
  });
});

describe("the browser's translator (ShopLocaleProvider)", () => {
  beforeEach(() => {
    state.brandCode = "SWISS_ARABIAN";
  });
  afterEach(cleanup);

  function Note() {
    const t = useShopCopy();
    return <p>{t("payments.secureNote")}</p>;
  }

  it("uses the brand name the page was rendered for", async () => {
    render(
      <ShopLocaleProvider locale={"ar" as never} messages={await loadMessages("ar" as never)} brandName="سابيل">
        <Note />
      </ShopLocaleProvider>,
    );
    expect(screen.getByText(/سابيل/)).toBeInTheDocument();
    expect(screen.queryByText(/سويس أرابيان/)).toBeNull();
  });

  it("without one, the brand of the address it runs on", async () => {
    state.brandCode = "SAPIL";
    render(
      <ShopLocaleProvider locale={"en" as never} messages={await loadMessages("en" as never)}>
        <Note />
      </ShopLocaleProvider>,
    );
    expect(screen.getByText(/Sapil never stores your full card number/)).toBeInTheDocument();
  });
});
