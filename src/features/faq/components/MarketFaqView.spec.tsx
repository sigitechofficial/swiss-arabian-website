import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { sanitizePageHtml } from "@/lib/html/sanitizePageHtml";
import { faqSectionsFromHtml } from "../utils/faqSections";
import { MarketFaqView } from "./MarketFaqView";

vi.mock("next/navigation", () => ({
  usePathname: () => "/faq",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const content = faqSectionsFromHtml(
  sanitizePageHtml(
    "<div><h2>ORDER</h2><h3>1. How can I cancel my order?</h3><p>Within 30 minutes.</p></div>" +
      "<div><h2>SAMPLES</h2><h3>1. Does Swiss Arabian sell samples?</h3><p>Yes, in store.</p></div>",
  ),
)!;

describe("MarketFaqView (/faq)", () => {
  it("topics as cards of questions that open in place, topic shortcuts, a way to contact us", () => {
    const { container } = render(<MarketFaqView title="FAQs" content={content} />);
    expect(screen.getByRole("heading", { level: 1, name: "FAQs" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: en["faq.topicsNav"] })).toHaveTextContent("ORDERSAMPLES");
    expect(container.querySelectorAll("details")).toHaveLength(2);
    expect(screen.getByText("Within 30 minutes.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: en.contact })).toHaveAttribute("href", expect.stringContaining("/contact"));
  });

  it("the search keeps matching questions (opened) and says when nothing matches", () => {
    const { container } = render(<MarketFaqView title="FAQs" content={content} />);
    const search = screen.getByRole("searchbox", { name: en["faq.search.label"] });
    fireEvent.change(search, { target: { value: "store" } });
    const shown = [...container.querySelectorAll("details")];
    expect(shown.map((details) => details.querySelector("summary")?.textContent)).toEqual(["Does Swiss Arabian sell samples?"]);
    expect(shown[0]).toHaveAttribute("open");
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByRole("status")).toHaveTextContent(en["faq.noMatches"]);
  });
});
