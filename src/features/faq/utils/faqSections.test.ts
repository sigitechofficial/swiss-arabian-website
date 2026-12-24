import { describe, expect, it } from "vitest";
import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import { faqSectionsFromHtml, paragraphsFromLineBreaks } from "./faqSections";

// The shape of the imported UAE FAQ: a div per topic, the topic an h2, each question an h3.
const uae = sanitizePageHtml(
  '<div><h2>GENERAL</h2><h3>1. Why is the brand called Swiss Arabian?</h3><p>A legacy.<br/>Since 1974.</p></div>' +
    '<div><h2>DELIVERY</h2><h3>2. What are the delivery charges?</h3><p>See <a href="/pages/shipping">shipping</a>.</p>' +
    "<h3>3. Do you deliver worldwide?</h3><p>Some countries.</p><ul><li>GCC</li></ul></div>",
);

describe("faqSectionsFromHtml: a market's FAQ text read as topics and questions", () => {
  it("reads topics, questions without their numbering, and whole answers (links, lists)", () => {
    const content = faqSectionsFromHtml(uae)!;
    expect(content.sections.map((section) => section.title)).toEqual(["GENERAL", "DELIVERY"]);
    const delivery = content.sections[1]!;
    expect(delivery.items.map((item) => item.questionHtml)).toEqual([
      "What are the delivery charges?",
      "Do you deliver worldwide?",
    ]);
    expect(delivery.items[0]!.answerHtml).toContain('<a href="/pages/shipping"');
    expect(delivery.items[1]!.answerHtml).toContain("<ul><li>GCC</li></ul>");
    expect(delivery.items[1]!.text).toBe("Do you deliver worldwide? Some countries. GCC");
  });

  it("with one heading level every heading is a question; ids are unique", () => {
    const content = faqSectionsFromHtml("<h3>٣. هل توصلون؟</h3><p>نعم.</p><h3>How long?</h3><p>Two days.</p>")!;
    expect(content.sections).toHaveLength(1);
    expect(content.sections[0]!.title).toBe("");
    expect(content.sections[0]!.items.map((item) => item.questionHtml)).toEqual(["هل توصلون؟", "How long?"]);
    expect(new Set(content.sections[0]!.items.map((item) => item.id)).size).toBe(2);
  });

  it("text that is not shaped as an FAQ is left as it is (null)", () => {
    expect(faqSectionsFromHtml("<p>Our FAQ is coming soon.</p>")).toBeNull();
    expect(faqSectionsFromHtml("<h2>Only one</h2><p>Answer.</p>")).toBeNull();
    expect(faqSectionsFromHtml("")).toBeNull();
  });
});

describe("paragraphsFromLineBreaks", () => {
  it("makes each line of a <br>-split paragraph its own paragraph and drops empty lines", () => {
    expect(paragraphsFromLineBreaks("<p>First line.<br>Second line.<br></p>")).toBe("<p>First line.</p><p>Second line.</p>");
    expect(paragraphsFromLineBreaks('<p dir="auto">A<br/>&nbsp;<br />B</p>')).toBe('<p dir="auto">A</p><p dir="auto">B</p>');
  });

  it("leaves paragraphs without line breaks as they are", () => {
    expect(paragraphsFromLineBreaks("<p>One.</p><ul><li>x<br>y</li></ul>")).toBe("<p>One.</p><ul><li>x<br>y</li></ul>");
  });

  it("is used for FAQ answers", () => {
    const faq = faqSectionsFromHtml("<h3>Q1</h3><p>A<br>B</p><h3>Q2</h3><p>C</p>");
    expect(faq?.sections[0]?.items[0]?.answerHtml).toBe("<p>A</p><p>B</p>");
  });
});
