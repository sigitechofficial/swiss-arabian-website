import { describe, expect, it } from "vitest";
import { contactBlocks, isContactPage, linkContactDetails } from "./contactBlocks";

describe("isContactPage", () => {
  it("knows a contact page by its template or by the contact address", () => {
    expect(isContactPage({ handle: "anything", templateSuffix: "contact" })).toBe(true);
    expect(isContactPage({ handle: "contact-us", templateSuffix: "new-contact-us-page" })).toBe(true);
    expect(isContactPage({ handle: "contact", templateSuffix: null })).toBe(true);
    expect(isContactPage({ handle: "contact-us", templateSuffix: null })).toBe(true);
  });

  it("leaves other pages alone, including the contact-information policy", () => {
    expect(isContactPage({ handle: "contact-information", templateSuffix: null })).toBe(false);
    expect(isContactPage({ handle: "about-us", templateSuffix: null })).toBe(false);
    expect(isContactPage({ handle: "shipping", templateSuffix: "page" })).toBe(false);
  });
});

const IMPORTED_CONTACT =
  '<div><h2>GET IN TOUCH</h2><p>Reach us on WhatsApp at +9718006177, Monday to Friday.</p><p></p>' +
  '<img src="https://cdn.example/OFFICE.webp" alt="Office"><p><strong>HEAD OFFICE</strong></p>' +
  "<p>Office 101, Shaqaeq Tower,</p><p>Al Taawun St, Sharjah, UAE</p><p></p>" +
  '<img src="https://cdn.example/CARE.webp" alt=""><p><strong>CUSTOMER CARE</strong></p>' +
  "<p>Email : care@example.test</p><p>WhatsApp Number: +971 800 6177</p></div>";

describe("contactBlocks", () => {
  it("cuts an imported contact page at its heading and its bold labels", () => {
    const { blocks } = contactBlocks(IMPORTED_CONTACT);
    expect(blocks.map((b) => b.title)).toEqual(["GET IN TOUCH", "HEAD OFFICE", "CUSTOMER CARE"]);
  });

  it("gives each label the icon placed just before it", () => {
    const { blocks } = contactBlocks(IMPORTED_CONTACT);
    expect(blocks[0].icon).toBeNull();
    expect(blocks[1].icon).toContain("OFFICE.webp");
    expect(blocks[2].icon).toContain("CARE.webp");
    expect(blocks[0].html).not.toContain("<img");
    expect(blocks[1].html).not.toContain("<img");
  });

  it("drops empty paragraphs and keeps the text", () => {
    const { blocks } = contactBlocks(IMPORTED_CONTACT);
    expect(blocks[1].html).toBe("<p>Office 101, Shaqaeq Tower,</p><p>Al Taawun St, Sharjah, UAE</p>");
    // The page's one wrapper <div> is unwrapped: no stray closing tag in the last block.
    expect(blocks[2].html).toBe("<p>Email : care@example.test</p><p>WhatsApp Number: +971 800 6177</p>");
  });

  it("works with any language's labels (nothing is read from the wording)", () => {
    const { blocks } = contactBlocks("<p><strong>المكتب الرئيسي</strong></p><p>الشارقة</p><p><b>خدمة العملاء</b></p><p>care@example.test</p>");
    expect(blocks.map((b) => b.title)).toEqual(["المكتب الرئيسي", "خدمة العملاء"]);
  });

  it("does not turn a paragraph with bold words inside a sentence into a label", () => {
    const { blocks, intro } = contactBlocks("<p>Call <strong>now</strong> please.</p>");
    expect(blocks).toEqual([]);
    expect(intro).toContain("Call");
  });

  it("moves an icon ending the intro into the first part (a page with no heading before its labels)", () => {
    const { intro, blocks } = contactBlocks(
      '<p>Call us on 8006177.</p><img src="https://cdn.example/OFFICE.webp" alt=""><p><strong>المكتب الرئيسي</strong></p><p>الشارقة</p>',
    );
    expect(intro).toBe("<p>Call us on 8006177.</p>");
    expect(blocks[0].icon).toContain("OFFICE.webp");
  });

  it("keeps text before the first label as the intro", () => {
    const { intro, blocks } = contactBlocks("<p>We reply within a day.</p><h2>Email</h2><p>a@b.co</p>");
    expect(intro).toBe("<p>We reply within a day.</p>");
    expect(blocks).toHaveLength(1);
  });
});

describe("linkContactDetails", () => {
  it("links email addresses and phone numbers exactly as written", () => {
    const html = linkContactDetails("<p>Email : care@example.test</p><p>WhatsApp Number: +971 800 6177</p>");
    expect(html).toContain('<a href="mailto:care@example.test" dir="ltr">care@example.test</a>');
    expect(html).toContain('<a href="tel:+9718006177" dir="ltr">+971 800 6177</a>');
  });

  it("links a 7-digit toll-free number, but not dates or short numbers", () => {
    const html = linkContactDetails("<p>Toll-free 8006177. Updated 2026-12-07, 07/12/2026. Box 1615.</p>");
    expect(html).toContain('<a href="tel:8006177" dir="ltr">8006177</a>');
    expect(html).not.toContain("tel:20261207");
    expect(html).not.toContain("tel:07122026");
    expect(html).not.toContain("tel:1615");
  });

  it("leaves existing links, tag attributes and short numbers alone", () => {
    const html = linkContactDetails('<p><a href="mailto:x@y.co">x@y.co</a> Office 101, P.O Box 1615</p><img src="https://a.b/123456789.webp">');
    expect(html).toBe('<p><a href="mailto:x@y.co">x@y.co</a> Office 101, P.O Box 1615</p><img src="https://a.b/123456789.webp">');
  });
});
