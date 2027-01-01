import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import type { Translator } from "@/lib/i18n/messages";
import { ContactPageView } from "./ContactPageView";

vi.mock("next/navigation", () => ({
  usePathname: () => "/contact",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const t = ((key: string) => (en as unknown as Record<string, string>)[key] ?? key) as Translator;
const contact = {
  phone: null,
  phoneUrl: null,
  whatsapp: "+971 800 6177",
  whatsappUrl: "https://wa.me/9718006177",
  email: "care@example.test",
  emailUrl: "mailto:care@example.test",
  hours: null,
  address: null,
};
// The imported UAE contact text: a section, then a row of blocks with icon pictures.
const body =
  '<div><h2>GET IN TOUCH</h2><p>WhatsApp us.</p></div><div><div><p><img src="https://cdn.example.test/office.webp" alt="Office"></p><p><strong>HEAD OFFICE</strong></p></div><div><p><img src="https://cdn.example.test/care.webp" alt=""></p><p><strong>CUSTOMER CARE</strong></p></div></div>';

describe("ContactPageView (/contact)", () => {
  it("one heading, the shop's translated one, not the imported page title; channels in a card", () => {
    render(<ContactPageView t={t} contact={contact} bodyHtml={body} />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([en.contact]);
    expect(screen.queryByText(/contact us page update/i)).toBeNull();
    const channels = screen.getByRole("region", { name: en["support.channels"] });
    expect(channels).toHaveClass("bg-white");
    expect(screen.getByRole("link", { name: /whatsapp/i })).toHaveAttribute("href", "https://wa.me/9718006177");
  });

  it("the market's text follows the channels as cards with line icons, without the imported pictures' boxes", () => {
    render(<ContactPageView t={t} contact={contact} bodyHtml={body} />);
    const parts = screen.getAllByRole("heading", { level: 3 });
    expect(parts.length).toBeGreaterThan(0);
    const channels = screen.getByRole("region", { name: en["support.channels"] });
    for (const part of parts) {
      expect(channels.compareDocumentPosition(part)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(part.closest("section")!.querySelector("svg")).not.toBeNull();
    }
  });

  it("without the market's text or channels it still offers next steps", () => {
    const { container } = render(<ContactPageView t={t} contact={null} bodyHtml={null} />);
    expect(container.querySelector("h3")).toBeNull();
    expect(screen.getByRole("link", { name: en["support.trackOrder"] })).toHaveAttribute("href", expect.stringContaining("/track"));
  });
});
