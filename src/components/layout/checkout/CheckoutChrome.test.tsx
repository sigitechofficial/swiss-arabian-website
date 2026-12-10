import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({
  // What Azure dev's backend lists for URD1 (one page per type).
  usePolicyLinks: () => ({
    EXCHANGE: "/pages/exchange-and-return-policy",
    PRIVACY: "/pages/privacy-policy",
    REFUND: "/pages/refund-policy",
    SHIPPING: "/pages/shipping-delivery-policy",
    TERMS: "/pages/terms-and-conditions",
    CONTACT: "/policies/contact-information",
  }),
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("../navbar/NavbarBrand", () => ({ NavbarBrand: () => <span data-brand>Swiss Arabian</span> }));

import { CheckoutFooter, CheckoutHeader } from "./CheckoutChrome";

describe("checkout frame (UAE-G854)", () => {
  it("header: back to the bag, the logo and 'Secure checkout'; no menu or search", () => {
    const { container } = render(<CheckoutHeader />);
    expect(screen.getByRole("link", { name: /Back to bag/ })).toHaveAttribute("href", "/cart");
    expect(screen.getByText("Secure checkout")).toBeInTheDocument();
    expect(container.querySelector("input, [role=search], nav")).toBeNull();
  });

  it("footer: the market's policy pages in order, then help; nothing else", () => {
    render(<CheckoutFooter />);
    const links = screen.getAllByRole("link").map((a) => [a.textContent, a.getAttribute("href")]);
    expect(links).toEqual([
      ["Shipping", "/pages/shipping-delivery-policy"],
      ["Refunds", "/pages/refund-policy"],
      ["Exchanges", "/pages/exchange-and-return-policy"],
      ["Privacy", "/pages/privacy-policy"],
      ["Terms", "/pages/terms-and-conditions"],
      ["Help & contact", "/contact"],
    ]);
  });
});
