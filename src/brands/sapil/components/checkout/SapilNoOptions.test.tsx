import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SapilNoOptions } from "./SapilNoOptions";

vi.mock("@/features/checkout/hooks/useNoOptionsHelp", () => ({
  useNoOptionsHelp: () => ({ otherCountry: true, contact: null, contactHref: "/contact" }),
}));
vi.mock("../commerce/shared", () => ({
  SapilLink: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

describe("SapilNoOptions (D143)", () => {
  it("offers the same next steps as Swiss Arabian: another country and the contact page", () => {
    render(<SapilNoOptions message="No delivery options are available for this address right now." />);
    expect(screen.getByText(/No delivery options/)).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/contact");
    expect(document.body.textContent).toMatch(/another country|country/i);
  });
});
