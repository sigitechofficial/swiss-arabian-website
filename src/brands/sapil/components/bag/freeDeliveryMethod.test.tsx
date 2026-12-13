import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SapilCopyProvider, englishFallback } from "../../i18n/SapilCopy";
import { SapilFreeDeliveryCard } from "./SapilBagDrawerView";

const locale = vi.hoisted(() => ({ current: "fr" }));
vi.mock("@/lib/i18n/ShopLocaleProvider", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/i18n/ShopLocaleProvider")>()),
  useShopLocale: () => locale.current,
}));

afterEach(() => {
  cleanup();
  locale.current = "fr";
});

describe("Sapil free-delivery card names the method only where the language has that sentence (B13-6)", () => {
  it("a language with only the plain sentence: the plain title, the method as the detail, no English", () => {
    // A third language: the plain "unlocked" sentence is translated, the one naming the method is not.
    const fr = { ...englishFallback, "bag.shipUnlocked": "Livraison gratuite débloquée" };
    render(
      <SapilCopyProvider messages={fr}>
        <SapilFreeDeliveryCard freeDelivery={{ state: "unlocked", method: "Livraison standard" }} />
      </SapilCopyProvider>,
    );
    expect(screen.getByText("Livraison gratuite débloquée")).toBeInTheDocument();
    expect(screen.getByText("Livraison standard")).toBeInTheDocument();
    expect(screen.queryByText(/unlocked/)).not.toBeInTheDocument();
  });

  it("English names the method in its sentence", () => {
    locale.current = "en";
    render(
      <SapilCopyProvider messages={englishFallback}>
        <SapilFreeDeliveryCard freeDelivery={{ state: "unlocked", method: "Standard delivery" }} />
      </SapilCopyProvider>,
    );
    expect(screen.getByText("Free Standard delivery unlocked")).toBeInTheDocument();
  });
});

describe("Sapil free-delivery card says what it counts only when a code makes the totals differ (UAE-G1075)", () => {
  const progress = { state: "progress" as const, remaining: "AED 20.00", threshold: "AED 250.00", percent: 92, method: null };
  it("plain when free delivery and the offer goals count the same total", () => {
    locale.current = "en";
    render(
      <SapilCopyProvider messages={englishFallback}>
        <SapilFreeDeliveryCard freeDelivery={progress} />
      </SapilCopyProvider>,
    );
    expect(screen.queryByText(/after discount codes/)).toBeNull();
  });
  it("names what it counts when they differ", () => {
    locale.current = "en";
    render(
      <SapilCopyProvider messages={englishFallback}>
        <SapilFreeDeliveryCard freeDelivery={{ ...progress, countsPaid: true }} />
      </SapilCopyProvider>,
    );
    expect(screen.getByText(/\(after discount codes\)/)).toBeInTheDocument();
  });
});
