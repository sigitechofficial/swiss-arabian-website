import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { SiteIntegrationsProvider } from "@/lib/site/SiteIntegrationsProvider";
import { SITE_INTEGRATIONS_OFF } from "@/lib/site/siteIntegrations.types";
import { CardScent, hasTopLine } from "./CardScent";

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
    expect(container.querySelector("span")).toHaveAttribute("aria-hidden", "true");
    expect(container.textContent?.trim()).toBe("");
  });

  it("has the stars at the end of the line, never cut; the families give way (owner, 2026-12-29)", () => {
    const { container } = render(<CardScent codes={["oriental-floral-woody"]} rating={{ average: 4.9, count: 16 }} />);
    const [family, stars] = container.firstElementChild!.children;
    expect(family).toHaveClass("line-clamp-1", "min-w-0");
    expect(stars).toHaveAttribute("data-card-rating");
    expect(stars).toHaveClass("shrink-0");
  });

  it("names one family on a narrow card (the menu, Pairs Well With)", () => {
    const { container } = render(<CardScent codes={["amber", "woody"]} firstOnly />);
    expect(container).toHaveTextContent(/^Amber$/);
  });

  it("shows stars alone for a product without families, and keeps the line for them in a rail", () => {
    const { container } = render(<CardScent codes={[]} rating={{ average: 5, count: 1 }} />);
    expect(container.firstElementChild!.children).toHaveLength(1);
    expect(hasTopLine({ rating: { average: 5, count: 1 } })).toBe(true);
    expect(hasTopLine({ fragranceFamilyCodes: [], rating: null })).toBe(false);
  });
});
