import { describe, expect, it } from "vitest";
import { linkedD2OnlyPages, withoutLinksTo } from "./d2OnlyLinks";
import type { D2Section } from "./sitePageSections";

const path = (url: string) => ({ type: "INTERNAL_PATH", url });
const hero = { id: "hero", type: "PAGE_HERO", config: { eyebrow: null, title: "Track", intro: null, image: "/a.jpg", mobileImage: null, imageAlt: null } } as D2Section;
const links = (urls: string[]) =>
  ({
    id: "links",
    type: "LINK_CARDS",
    config: { eyebrow: null, heading: "Other ways", intro: null, numeral: null, style: "list", items: urls.map((url, i) => ({ id: `l${i}`, title: url, body: null, linkLabel: null, link: path(url) })) },
  }) as D2Section;
const topics = (urls: string[]) =>
  ({
    id: "topics",
    type: "HELP_TOPICS",
    config: { heading: "Help", items: urls.map((url, i) => ({ id: `t${i}`, label: url, eyebrow: null, title: null, text: "x", ruleKeys: [], ctaLabel: "Go", link: path(url), whatsappMessage: null })) },
  }) as D2Section;
const cta = (url: string) =>
  ({ id: "cta", type: "CTA_BAND", config: { eyebrow: null, heading: "Apply", body: null, ctaLabel: "Go", link: path(url), secondaryCtaLabel: null } }) as unknown as D2Section;

const cards = (urls: Array<string | null>) =>
  ({
    id: "cards",
    type: "INFO_CARDS",
    config: {
      eyebrow: null, heading: null, intro: null, columns: 2, layout: "columns", numeral: null,
      items: urls.map((url, i) => ({ id: `c${i}`, title: `Card ${i}`, body: "Text", mark: "plain", linkLabel: url ? "Go" : null, link: url ? path(url) : null })),
    },
  }) as unknown as D2Section;

describe("links to Design 2 only pages", () => {
  it("info card links count, and a card whose page is not live keeps its text but loses its link", () => {
    expect(linkedD2OnlyPages([cards(["/track-with-courier", null])])).toEqual(["track-courier"]);
    const [kept] = withoutLinksTo([cards(["/track-with-courier", "/contact"])], new Set(["track-courier"]));
    const items = (kept as Extract<D2Section, { type: "INFO_CARDS" }>).config.items;
    expect(items.map((item) => [item.title, item.linkLabel])).toEqual([["Card 0", null], ["Card 1", "Go"]]);
    const same = cards(["/contact"]);
    expect(withoutLinksTo([same], new Set(["track-courier"]))[0]).toBe(same);
  });

  it("finds the Design 2 only pages linked from lists, help topics and call-to-action bands", () => {
    expect(linkedD2OnlyPages([hero, links(["/track-with-courier", "/contact"]), topics(["/become-a-sales-partner"]), cta("/join-our-team")]).sort()).toEqual(
      ["join-our-team", "sales-partner", "track-courier"],
    );
    expect(linkedD2OnlyPages([hero, links(["/contact", "/faq"])])).toEqual([]);
  });

  it("leaves out only what leads to a page that is not live, and a list it empties", () => {
    const gone = new Set(["track-courier", "sales-partner", "join-our-team"] as const);
    const out = withoutLinksTo([hero, links(["/track-with-courier", "/contact"]), topics(["/become-a-sales-partner", "/track"]), cta("/join-our-team")], gone);
    expect(out.map((section) => section.type)).toEqual(["PAGE_HERO", "LINK_CARDS", "HELP_TOPICS"]);
    const [, list, help] = out;
    expect(list.type === "LINK_CARDS" && list.config.items.map((item) => item.title)).toEqual(["/contact"]);
    expect(help.type === "HELP_TOPICS" && help.config.items.map((item) => item.label)).toEqual(["/track"]);
    expect(withoutLinksTo([hero, links(["/track-with-courier"])], gone)).toEqual([hero]);
  });

  it("keeps everything when the linked pages are live", () => {
    const sections = [hero, links(["/track-with-courier", "/contact"]), cta("/join-our-team")];
    expect(withoutLinksTo(sections, new Set())).toEqual(sections);
  });
});
