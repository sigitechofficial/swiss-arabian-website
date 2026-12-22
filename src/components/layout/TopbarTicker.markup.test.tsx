import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { TopbarTicker } from "./TopbarTicker";

vi.mock("@/features/cms/hooks/useCmsGlobalRegion", () => ({
  useAnnouncementBar: () => ({
    items: [{ message: "New: **The Scent Society** · four expressions", link: null }],
    backgroundColor: null,
    textColor: null,
    rotationIntervalMs: null,
    otherLanguage: null,
  }),
}));
vi.mock("@/features/cms/components/CmsCtaLink", () => ({
  CmsCtaLink: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}));

// UAE-G1304: a message the CMS formats with **bold** printed its markers ("NEW: **THE SCENT SOCIETY**").
describe("the Swiss Arabian top bar sets the message as the CMS formats it", () => {
  it("bolds **words** and never shows the markers, in the line or its tooltip", () => {
    window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never;
    const { container } = render(<TopbarTicker />);
    const text = container.querySelector("[data-ticker-text]");
    expect(text?.innerHTML).toBe("New: <b>The Scent Society</b> · four expressions");
    expect(container.textContent).not.toContain("**");
    expect(screen.getByTitle("New: The Scent Society · four expressions")).toBeInTheDocument();
  });
});
