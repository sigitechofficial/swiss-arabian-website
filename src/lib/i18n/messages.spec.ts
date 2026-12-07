import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  createTranslator,
  englishTranslator,
  formatMessage,
  getTranslator,
  loadMessages,
  messageFilesFor,
} from "./messages";

/** Every language file next to English (`src/messages/<locale>.json`). */
const MESSAGE_DIR = path.resolve(__dirname, "../../messages");
const LANGUAGE_FILES = readdirSync(MESSAGE_DIR)
  .filter((name) => name.endsWith(".json") && name !== "en.json")
  .map((name) => ({
    locale: name.replace(/\.json$/, ""),
    messages: JSON.parse(readFileSync(path.join(MESSAGE_DIR, name), "utf8")) as Record<string, unknown>,
  }));

/**
 * English keys a language may leave out on purpose (it then reads English),
 * by locale, each with its reason.
 */
const ENGLISH_ON_PURPOSE: Record<string, string[]> = {
  ar: [
    // Newsletter sign-up, consent line and email-link pages (UAE-G356, 2026-12-06): new English wording,
    // read in English until the translation pack brings the Arabic (AGENTS.md rule 7).
    "newsletter.consent",
    "newsletter.checkInbox",
    "newsletter.invalid",
    "newsletter.failed",
    "newsletter.unavailable",
    "newsletter.tooMany",
    "newsletter.sending",
    "newsletterConfirmTitle",
    "newsletterConfirmBody",
    "newsletterConfirmAction",
    "newsletterConfirmDone",
    "newsletterConfirmExpired",
    "newsletterConfirmFailed",
    "newsletterUnsubscribeTitle",
    "newsletterUnsubscribeBody",
    "newsletterUnsubscribeAction",
    "newsletterUnsubscribeDone",
    "newsletterUnsubscribeFailed",
    "newsletterLinkError",
    // The FAQ page description stays English as before the move to message files.
    "pages.faq.description",
    // "{amount} to go" is shown inside a progress bar whose Arabic wording is still to be approved.
    "promo.toGo",
    // Offer stamp (UAE-G208, 2026-12-05): new English wording, read in English until the
    // translation pack brings the Arabic (AGENTS.md rule 7). promo.offerWord kept its Arabic (UAE-G360).
    "promo.upToPercentOff",
    // Accessible names and the empty-filter text moved out of the markup (UAE-G368, 2026-12-05):
    // new English wording until the translation pack brings the Arabic (AGENTS.md rule 7).
    "blog.pagination.label",
    "catalog.filters.noMatches",
    "cms.banner.label",
    "landing.featureCards.label",
    "landing.hero.nextSlide",
    "landing.hero.previousSlide",
    "landing.reel.mute",
    "landing.reel.next",
    "landing.reel.pause",
    "landing.reel.play",
    "landing.reel.previous",
    "landing.reel.unmute",
    "nav.breadcrumb",
    "pdp.quantity",
    "reviews.sectionLabel",
    "ui.toast.dismiss",
    // The 3-D Secure Cancel (DECISIONS #9, 2026-12-06): new English wording until the pack.
    "checkout.paymob.threeDs.cancel",
    // Staff discount in the bag and checkout summary (2026-12-01): new English wording, read in English
    // until the translation pack brings the Arabic (AGENTS.md rule 7: no hand-edited language files).
    "employee.summary.allowanceShort",
    "employee.summary.appliedNote",
    "employee.summary.appliedWithPromotion",
    "employee.summary.lineBlocked",
    "employee.summary.promotionPriority",
    "employee.summary.rateTag",
    "employee.summary.stepOriginal",
    "employee.summary.stepPromotion",
    "employee.summary.stepStaff",
    // Assistant comparison of two products (G72, 2026-12-02): new English wording, read in English
    // until the translation pack brings the Arabic (AGENTS.md rule 7: no hand-edited language files).
    "assistant.comparisonLabel",
    // Assistant offer cards (G155, 2026-12-04): new English wording, read in English
    // until the translation pack brings the Arabic (AGENTS.md rule 7: no hand-edited language files).
    "assistant.offers.code",
    "assistant.offers.copied",
    "assistant.offers.copy",
    "assistant.offers.copyLabel",
    "assistant.offers.ends",
    "assistant.offers.enterCode",
    "assistant.offers.label",
    "assistant.offers.shop",
    "assistant.offers.signIn",
    "assistant.offers.signInFirst",
    // Offer end date on the product page and in the bag (G103, 2026-12-04): new English wording, read in
    // English until the translation pack brings the Arabic (AGENTS.md rule 7: no hand-edited language files).
    "promo.endsOn",
    // Other bottles of the same fragrance on the product page (UAE-G168, 2026-12-04): new English
    // wording, read in English until the translation pack brings the Arabic.
    "pdp.otherBottles.soldOut",
    "pdp.otherBottles.title",
    // Courier tracking link on the chat's order cards (G171, 2026-12-04): new English wording,
    // read in English until the translation pack brings the Arabic (AGENTS.md rule 7).
    "assistant.afterSales.trackShipment",
    // "Only N left" from the market's real stock (UAE-G103, 2026-12-04): new English wording, read in
    // English until the translation pack brings the Arabic.
    "pdp.fewLeft",
    "assistant.fewLeft",
    // Same-day dispatch cut-off countdown (UAE-G105, 2026-12-04): new English wording, read in
    // English until the translation pack brings the Arabic.
    "pdp.shipping.cutoff",
    "pdp.shipping.cutoffHoursMinutes",
    "pdp.shipping.cutoffHours",
    "pdp.shipping.cutoffMinutes",
    // What a gift set holds and its saving on the product page (UAE-G81, 2026-12-04): new English wording,
    // read in English until the translation pack brings the Arabic (AGENTS.md rule 7).
    "pdp.set.eyebrow",
    "pdp.set.notShown",
    "pdp.set.quantity",
    "pdp.set.quantityAndPrice",
    "pdp.set.saving",
    "pdp.set.savingPercent",
    "pdp.set.title",
    "pdp.set.titleEm",
    "pdp.set.worth",
    // Concentration names (UAE-G219, 2026-12-05): were hard-coded English in code, now messages;
    // read in English until the translation pack brings the Arabic (AGENTS.md rule 7).
    "catalog.concentration.edp",
    "catalog.concentration.extrait",
    // Server-decided offer progress, free delivery and markdown (UAE-G448, G449, G450, 2026-12-05):
    // new English wording, read in English until the translation pack brings the Arabic (AGENTS.md rule 7).
    "promo.toGoProductNotCounted",
    "promo.spendGoalMet",
    "promotions.qualify.spendFreeMethod",
    "promotions.qualify.freeMethodUnlocked",
    "catalog.markdown.wasPrice",
    // Per-market limit of one item per bag line (UAE-G461, 2026-12-06): new English wording, read in
    // English until the translation pack brings the Arabic (AGENTS.md rule 7).
    "error.lineLimit",
    "cart.lineLimitNote",
    "cart.issue.LINE_QUANTITY_LIMIT",
    "checkout.issue.LINE_QUANTITY_LIMIT",
    // Order number field hint without one market's number format (UAE-G462, 2026-12-06).
    "track.orderNumberPlaceholder",
    // Wheel prize code that works once the email is confirmed (UAE-G313, 2026-12-07): new English
    // wording, read in English until the translation pack brings the Arabic (AGENTS.md rule 7).
    "onsite.words.confirmEmailToUse",
  ],
};

/** A note about the file itself (e.g. "draft translation"), not a message. */
const isFileNote = (key: string) => key === "$comment";

/** The file's own note marks it a draft (machine translation, not yet reviewed). */
const isDraft = (messages: Record<string, unknown>) =>
  typeof messages.$comment === "string" && messages.$comment.startsWith("DRAFT");

const slotNames = (value: unknown) =>
  [...new Set([...JSON.stringify(value).matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

describe("message files", () => {
  it("finds the language files", () => {
    expect(LANGUAGE_FILES.map((file) => file.locale)).toContain("ar");
    expect(LANGUAGE_FILES.map((file) => file.locale)).toContain("fr");
  });

  it("French (draft) reads its own wording with French plural rules", () => {
    // Read the French file directly: which languages a market serves comes from the backend.
    const fr = LANGUAGE_FILES.find((file) => file.locale === "fr")!.messages;
    const t = createTranslator("fr", fr as Parameters<typeof createTranslator>[1]);
    expect(t("home")).toBe("Accueil");
    // French "one" covers 0 and 1.
    expect(t("catalog.productCount", { count: 0 })).toBe("0 produit");
    expect(t("catalog.productCount", { count: 1 })).toBe("1 produit");
    expect(t("catalog.productCount", { count: 2 })).toBe("2 produits");
  });

  it.each(LANGUAGE_FILES)("$locale.json has every English key (or leaves it out on purpose)", ({ locale, messages }) => {
    const missing = Object.keys(en).filter((key) => !(key in messages));
    // A draft language (its file note starts with "DRAFT") is filled through the translation pack;
    // until then a missing key reads English. A language shoppers are served must be complete.
    if (isDraft(messages)) return;
    expect(missing.sort()).toEqual([...(ENGLISH_ON_PURPOSE[locale] ?? [])].sort());
    // No key that English does not define (a `$comment` note about the file is allowed).
    expect(Object.keys(messages).filter((key) => !(key in en) && !isFileNote(key))).toEqual([]);
  });

  it.each(LANGUAGE_FILES)("$locale.json uses the same {slots} as English", ({ locale, messages }) => {
    const english = en as Record<string, unknown>;
    for (const [key, value] of Object.entries(messages)) {
      if (!(key in english)) continue;
      const own = slotNames(value);
      const reference = slotNames(english[key]);
      // A plural form may say the number in words ("منتج واحد"): {count} is optional there.
      const plural = typeof value === "object" && value !== null;
      const comparable = (names: string[]) => (plural ? names.filter((name) => name !== "count") : names);
      // promo.viewAllBenefits: the Arabic wording names the link itself ({label}).
      if (key === "promo.viewAllBenefits" && locale === "ar") continue;
      expect(comparable(own), `${locale}: ${key}`).toEqual(comparable(reference));
    }
  });

  it.each(LANGUAGE_FILES)("$locale.json plural entries have an `other` form", ({ locale, messages }) => {
    for (const [key, value] of Object.entries(messages)) {
      if (typeof value === "object" && value !== null) {
        expect((value as Record<string, unknown>).other, `${locale}: ${key}`).toEqual(expect.any(String));
      }
    }
  });
});

describe("loading and formatting", () => {
  it("loads a locale's file over English", async () => {
    const messages = await loadMessages("ar");
    expect(messages.home).toBe("الرئيسية");
    // Missing in ar.json: English wording.
    expect(messages["promo.toGo"]).toBe("{amount} to go");
  });

  it("unknown locales read the default language", async () => {
    const t = await getTranslator("xx");
    expect(t("home")).toBe("Home");
  });

  it("fills placeholders", async () => {
    const t = await getTranslator("ar");
    expect(t("listing.pageTitle", { title: "العود", page: 2 })).toBe("العود – صفحة 2");
    expect(englishTranslator("listing.metaDescription", { title: "Oud", brand: "Swiss Arabian" })).toBe(
      "Shop Oud at Swiss Arabian: browse the full range of fragrances online.",
    );
    // A value that is not given stays visible rather than vanishing.
    expect(englishTranslator("listing.pageTitle", { title: "Oud" })).toBe("Oud – Page {page}");
  });

  it("chooses plural forms by the language's rules", async () => {
    expect(englishTranslator("catalog.productCount", { count: 1 })).toBe("1 product");
    expect(englishTranslator("catalog.productCount", { count: 0 })).toBe("0 products");
    expect(englishTranslator("catalog.productCount", { count: 5 })).toBe("5 products");
    const t = await getTranslator("ar");
    expect(t("catalog.productCount", { count: 0 })).toBe("لا توجد منتجات");
    expect(t("catalog.productCount", { count: 1 })).toBe("منتج واحد");
    expect(t("catalog.productCount", { count: 2 })).toBe("منتجان");
    expect(t("catalog.productCount", { count: 3 })).toBe("3 منتجات");
    expect(t("catalog.productCount", { count: 11 })).toBe("11 منتجًا");
    expect(t("catalog.productCount", { count: 100 })).toBe("100 منتج");
  });

  it("writes a plural's count in the page's number format with Latin digits", async () => {
    expect(englishTranslator("catalog.productCount", { count: 1234 })).toBe("1,234 products");
    const t = await getTranslator("ar");
    expect(t("catalog.productCount", { count: 3 })).toBe("3 منتجات");
    expect(t("catalog.productCount", { count: 1234 })).not.toMatch(/[٠-٩]/);
  });

  it("reads a regional language over its base language", () => {
    expect(messageFilesFor("fr-ca")).toEqual(["fr", "fr-ca"]);
    expect(messageFilesFor("pt-br")).toEqual(["pt", "pt-br"]);
    expect(messageFilesFor("ar")).toEqual(["ar"]);
  });

  it("falls back to English, then to the key", () => {
    const t = createTranslator("fr", { home: "Accueil" });
    expect(t("home")).toBe("Accueil");
    expect(t("tryAgain")).toBe("Try again");
    expect(formatMessage("fr", {}, "no.such.key")).toBe("no.such.key");
  });
});
