import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { SiteIntegrationsProvider } from "@/lib/site/SiteIntegrationsProvider";
import { SITE_INTEGRATIONS_OFF } from "@/lib/site/siteIntegrations.types";
import { CardScent } from "./CardScent";

describe("CardScent: the scent's main families above a card's name", () => {
  it("shows the first two, in the product's order", () => {
    const { container } = render(<CardScent codes={["fruity", "floral", "amber"]} />);
    expect(container).toHaveTextContent(/^Fruity · Floral$/);
  });

  it("leaves the second family out on phones, with its dot, so the line stays single", () => {
    render(<CardScent codes={["fruity", "floral"]} />);
    expect(screen.getByText("· Floral")).toHaveClass("max-[767px]:hidden");
    expect(screen.getByText("Fruity")).not.toHaveClass("max-[767px]:hidden");
  });

  it("shows one when the product has one, with its words apart", () => {
    const { container } = render(<CardScent codes={["white-floral"]} />);
    expect(container).toHaveTextContent(/^White Floral$/);
  });

  it.each([
    ["ar", "خشبي · Green"],
    ["fr", "Boisé · Green"],
    ["en", "Woody · Green"],
  ])("names them in the page's language (%s), one that is not on the list by its code", (locale, line) => {
    const { container } = render(
      <ShopLocaleProvider locale={locale} messages={{}}>
        <SiteIntegrationsProvider
          value={{ ...SITE_INTEGRATIONS_OFF, fragranceFamilies: { woody: { en: "Woody", ar: "خشبي", fr: "Boisé" } } }}
        >
          <CardScent codes={["woody", "green"]} />
        </SiteIntegrationsProvider>
      </ShopLocaleProvider>,
    );
    expect(container.textContent).toBe(line);
  });

  it("draws no empty line without families", () => {
    const { container, rerender } = render(<CardScent codes={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<CardScent codes={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("keeps the line empty, and silent, beside cards that name a scent (owner, 2026-12-26)", () => {
    const { container } = render(<CardScent codes={null} keepLine />);
    expect(container.querySelector("p")).toHaveAttribute("aria-hidden", "true");
    expect(container.textContent?.trim()).toBe("");
  });
});
