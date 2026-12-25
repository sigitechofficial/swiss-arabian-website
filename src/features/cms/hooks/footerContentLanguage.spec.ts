import { describe, expect, it } from "vitest";
import { otherContentLanguage, parseFooterContent } from "./useCmsGlobalRegion";

const footer = [{ type: "FOOTER", data: { newsletterHeading: "Subscribe", showPaymentBadges: false } }] as never;

describe("footer wording and the page's language", () => {
  it("uses the market's own wording when it is in the page's language", () => {
    expect(parseFooterContent(footer, otherContentLanguage("en-AE", "en")).newsletterHeading).toBe("Subscribe");
    expect(parseFooterContent(footer, otherContentLanguage(null, "ar")).newsletterHeading).toBe("Subscribe");
  });

  it("leaves other-language wording to the shop's translation, and keeps the settings", () => {
    const content = parseFooterContent(footer, otherContentLanguage("en", "ar"));
    expect(content.newsletterHeading).toBeNull();
    expect(content.showPaymentBadges).toBe(false);
  });
});
