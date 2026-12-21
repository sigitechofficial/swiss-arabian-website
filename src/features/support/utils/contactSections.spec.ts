import { describe, expect, it } from "vitest";
import { contactSections } from "./contactSections";

// The UAE contact text as the admin editor saves it on Azure dev: flat, with blank lines.
const flat =
  '<h2>GET IN TOUCH</h2><p>WhatsApp us.</p><p></p><img src="https://cdn.example.test/office.webp" alt="Office" /><p><strong>HEAD OFFICE</strong></p><p>Office 101</p><p>Sharjah</p><p></p><img src="https://cdn.example.test/care.webp" alt="" /><p><strong>CUSTOMER CARE</strong></p><p>Email</p>';

describe("contactSections", () => {
  it("groups flat text: heading → section card, pictures → a row of icon cards, blanks dropped", () => {
    expect(contactSections(flat)).toBe(
      '<div><h2>GET IN TOUCH</h2><p>WhatsApp us.</p></div>' +
        '<div><div><img src="https://cdn.example.test/office.webp" alt="Office" /><p><strong>HEAD OFFICE</strong></p><p>Office 101</p><p>Sharjah</p></div>' +
        '<div><img src="https://cdn.example.test/care.webp" alt="" /><p><strong>CUSTOMER CARE</strong></p><p>Email</p></div></div>',
    );
  });

  it("a picture inside its own paragraph also starts a block; a heading under it names that block", () => {
    const html = '<p><img src="a.webp" alt=""></p><h3>Care</h3><p>Call</p>';
    expect(contactSections(html)).toBe('<div><div><p><img src="a.webp" alt=""></p><h3>Care</h3><p>Call</p></div></div>');
  });

  it("keeps text that is already wrapped, and plain text becomes one card", () => {
    const wrapped = "<div><h2>A</h2></div><div><div><p>B</p></div></div>";
    expect(contactSections(wrapped)).toBe(wrapped);
    expect(contactSections("<p>Just text</p>")).toBe("<div><p>Just text</p></div>");
  });
});
