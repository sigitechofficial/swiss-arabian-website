import { describe, expect, it } from "vitest";
import * as content from "./accountDashboardContent";

/** QA 21 Dec: My Account > Help > Contact us opened the FAQ (/faq#contact, no such section). */
describe("My Account help links", () => {
  it("Contact us opens the market's contact page", () => {
    const all: unknown[] = Object.values(content).flatMap((value) => (Array.isArray(value) ? value : []));
    const contact = all.find(
      (item) => (item as { titleKey?: string } | null)?.titleKey === "account.help.contact",
    ) as { href: string } | undefined;
    expect(contact?.href).toBe("/contact");
  });
});
