import { describe, expect, it } from "vitest";
import type { NavItem } from "@/features/navigation/types/navigation";
import { englishTranslator } from "@/lib/i18n/messages";
import { footerColumns, footerCopyright } from "./SiteFooter";

const link = (id: string, label: string, href: string | null): NavItem => ({
  id,
  label,
  slug: null,
  type: "URL",
  href,
});

describe("site footer", () => {
  it("turns the market footer menu into columns: heading + its links", () => {
    const columns = footerColumns([
      {
        ...link("shop", "SHOP", null),
        type: "GROUP_HEADER",
        children: [link("a", "Men", "/collections/men"), link("b", "No link", null)],
      },
      {
        ...link("more", "MORE LINKS", null),
        type: "GROUP_HEADER",
        children: [link("c", "Careers", "https://careers.example.com")],
      },
      link("d", "FAQ", "/pages/faq"),
    ]);
    expect(columns).toEqual([
      { id: "shop", heading: "SHOP", links: [{ label: "Men", href: "/collections/men" }] },
      {
        id: "more",
        heading: "MORE LINKS",
        links: [{ label: "Careers", href: "https://careers.example.com" }],
      },
      { id: "links", heading: "", links: [{ label: "FAQ", href: "/pages/faq" }] },
    ]);
  });

  it("no footer menu means no link columns (nothing made up)", () => {
    expect(footerColumns([])).toEqual([]);
  });
});

describe("footer copyright (UAE-G713)", () => {
  it("names this website's brand and the current year, never a fixed market", () => {
    const line = footerCopyright(null, englishTranslator, { year: 2027, brand: "Swiss Arabian" });
    expect(line).toBe("Copyright © 2027 Swiss Arabian");
    expect(line).not.toContain("Global");
  });

  it("the market's own text from the admin wins", () => {
    expect(
      footerCopyright("  © Swiss Arabian Perfumes LLC  ", englishTranslator, {
        year: 2027,
        brand: "Swiss Arabian",
      }),
    ).toBe("© Swiss Arabian Perfumes LLC");
  });
});
