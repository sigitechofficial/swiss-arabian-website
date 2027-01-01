import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({ usePathname: () => "/contact" }));
vi.mock("next/image", () => ({ default: () => null }));
// The fonts wrapper reads the site settings on the server; here a plain wrapper.
vi.mock("./D2ReadingFonts", () => ({
  D2ReadingFonts: ({ className, children }: { className: string; children: React.ReactNode }) => (
    <div className={className}>{children}</div>
  ),
}));
vi.mock("@/features/website-forms/components/FormCard", () => ({
  FormCard: ({ form, title }: { form: { key: string }; title?: string }) => <p>{`${form.key} ${title}`}</p>,
}));
vi.mock("./D2Sections", () => ({
  D2Hero: ({ children }: { children?: React.ReactNode }) => <div data-testid="hero">{children}</div>,
  D2SectionList: () => null,
}));

import { D2ContactPage, sameNumber } from "./D2ContactPage";
import type { D2Section } from "./sitePageSections";

const t = ((key: string) => `[${key}]`) as never;
const hero = { id: "hero", type: "PAGE_HERO", config: { eyebrow: null, title: "Contact us", intro: null, image: "/a.jpg", mobileImage: null, imageAlt: null } } as D2Section;
const care = {
  phone: "+971 800 6177",
  phoneUrl: "tel:+9718006177",
  whatsapp: "+9718006177",
  whatsappUrl: "https://wa.me/9718006177",
  email: "care@example.test",
  emailUrl: "mailto:care@example.test",
  hours: null,
  address: "Office 101, Sharjah",
};
const body = "<div><h2>Get in touch</h2><p>Old contact text</p></div>";

const form = { key: "ask-us", version: 1, maxFileBytes: 1, sections: [] };

describe("Design 2 Contact", () => {
  it("compares phone numbers by their digits", () => {
    expect(sameNumber("+971 800 6177", "+9718006177")).toBe(true);
    expect(sameNumber("+971 800 6177", "+971 4 123 4567")).toBe(false);
    expect(sameNumber("", "")).toBe(false);
    expect(sameNumber("+971 800 6177", null)).toBe(false);
  });

  it("shows one WhatsApp column when the phone is the same number, and not the old text it repeats", () => {
    render(<D2ContactPage t={t} sections={[hero]} contact={care} bodyHtml={body} />);
    expect(screen.getByText("[support.whatsapp]")).toBeTruthy();
    expect(screen.queryByText("[support.call]")).toBeNull();
    expect(screen.getByText("[designPages.headOffice]")).toBeTruthy();
    expect(screen.queryByText("Old contact text")).toBeNull();
  });

  it("keeps a different phone number, and the page text while customer care lacks details", () => {
    render(<D2ContactPage t={t} sections={[hero]} contact={{ ...care, phone: "+971 4 123 4567", phoneUrl: "tel:+97141234567", address: null }} bodyHtml={body} />);
    expect(screen.getByText("[support.call]")).toBeTruthy();
    expect(screen.getByText("Old contact text")).toBeTruthy();
  });

  it("shows the form beside the channels under its heading, also when customer care replaces the old text", () => {
    render(<D2ContactPage t={t} sections={[hero]} contact={care} bodyHtml={body} form={form} zoneCode="UAE" />);
    expect(screen.getByText("ask-us [forms.railTitle.contact]")).toBeTruthy();
    expect(screen.queryByText("Old contact text")).toBeNull();
  });
});
