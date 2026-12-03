import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { OfferCards } from "./OfferCards";
import type { AssistantOfferCard } from "../types";

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const offer = (over: Partial<AssistantOfferCard> = {}): AssistantOfferCard => ({
  campaignCode: "EID",
  title: "Eid offer",
  benefit: "20% off perfume oils",
  qualify: "Spend AED 300",
  needsCode: false,
  code: null,
  signInToUse: false,
  endsOn: null,
  path: null,
  ...over,
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("OfferCards (UAE-G155)", () => {
  it("shows what the offer gives, how to qualify and its last day", () => {
    render(<OfferCards offers={[offer({ endsOn: "7 December" })]} accent="#123" />);
    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("Eid offer");
    expect(card).toHaveTextContent("20% off perfume oils");
    expect(card).toHaveTextContent("Spend AED 300");
    expect(card).toHaveTextContent("Ends 7 December");
    expect(screen.getByRole("list", { name: "Current offers" })).toBeInTheDocument();
  });

  it("shows a shown code as an identifier with a Copy button that copies it", async () => {
    const writeText = vi.fn(async () => undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<OfferCards offers={[offer({ needsCode: true, code: "EID20" })]} accent="#123" />);
    const code = screen.getByText("EID20");
    expect(code.tagName).toBe("BDI");
    expect(code).toHaveAttribute("dir", "ltr");
    expect(code).toHaveAttribute("translate", "no");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy the code EID20" }));
    });
    expect(writeText).toHaveBeenCalledWith("EID20");
    expect(screen.getByRole("button", { name: "Copy the code EID20" })).toHaveTextContent("Copied");
    expect(screen.getByRole("status")).toHaveTextContent("Code EID20 copied");
  });

  it("says a code is needed when the shop does not show it, and never invents one", () => {
    render(<OfferCards offers={[offer({ needsCode: true, code: null })]} accent="#123" />);
    expect(screen.getByRole("listitem")).toHaveTextContent("Enter the offer's code at checkout.");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says when the shopper must sign in, with a sign-in link", () => {
    render(<OfferCards offers={[offer({ signInToUse: true })]} accent="#123" />);
    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("For signed-in customers.");
    expect(within(card).getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  });

  it("links only to the shop's own offer page", () => {
    render(
      <OfferCards
        offers={[
          offer({ campaignCode: "A", path: "/offers/EID" }),
          offer({ campaignCode: "B", title: "Other", path: "https://evil.example/offers/x" }),
        ]}
        accent="#123"
      />,
    );
    const links = screen.getAllByRole("link", { name: "Shop the offer" });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/offers/EID");
  });

  it("draws nothing without offers", () => {
    const { container } = render(<OfferCards offers={[]} accent="#123" />);
    expect(container).toBeEmptyDOMElement();
  });
});
