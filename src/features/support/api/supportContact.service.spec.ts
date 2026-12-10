import { describe, expect, it } from "vitest";
import { readSupportContact } from "./supportContact.service";

describe("market customer-care channels (UAE-G832)", () => {
  it("keeps WhatsApp, tel: and mailto: links only", () => {
    const contact = readSupportContact({
      phone: "+965 1800 800",
      phoneUrl: "tel:+9651800800",
      whatsapp: "+965 9999 0000",
      whatsappUrl: "https://wa.me/96599990000",
      email: "care@example.com",
      emailUrl: "mailto:care@example.com",
      hours: "Sat-Thu 9-21",
    });
    expect(contact?.whatsappUrl).toBe("https://wa.me/96599990000");
    expect(contact?.phoneUrl).toBe("tel:+9651800800");
    expect(readSupportContact({ whatsappUrl: "javascript:alert(1)", phoneUrl: "https://x" })).toBeNull();
  });

  it("is null when the market has no channel", () => {
    expect(readSupportContact(null)).toBeNull();
    expect(readSupportContact({ hours: "9-5" })).toBeNull();
  });
});
