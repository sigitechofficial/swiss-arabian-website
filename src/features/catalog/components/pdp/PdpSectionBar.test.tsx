import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PdpSectionBar } from "./PdpSectionBar";

function Page({ hasReviews = true, pairs = false }: { hasReviews?: boolean; pairs?: boolean }) {
  return (
    <div>
      <section><h1 id="product-name">Name</h1></section>
      <PdpSectionBar hasReviews={hasReviews} />
      <section><h2 id="composition-heading">The composition</h2></section>
      <section id="pdp-reviews">Reviews</section>
      {pairs ? <section><h2 id="companion-heading">Pairs well with</h2></section> : null}
    </div>
  );
}
const words = () => screen.getAllByRole("link").map((link) => link.textContent);

describe("the product page's section bar (owner, 2026-12-28)", () => {
  const scrollTo = vi.fn();
  beforeEach(() => {
    scrollTo.mockClear();
    vi.stubGlobal("scrollTo", scrollTo);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("names only the sections on the page, and one that arrives later", async () => {
    const { rerender } = render(<Page />);
    expect(words()).toEqual(["Overview", "Composition", "Reviews"]);
    rerender(<Page pairs />);
    await waitFor(() => expect(words()).toEqual(["Overview", "Composition", "Reviews", "Pairs"]));
  });

  it("leaves out the reviews of a product without any", () => {
    render(<Page hasReviews={false} />);
    expect(words()).toEqual(["Overview", "Composition"]);
  });

  it("is away while the buying part is still on the screen", async () => {
    let end = 900;
    const place = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const top = this.tagName === "SPAN" ? end : 0;
      return { top, bottom: top, left: 0, width: 0, height: 0 } as DOMRect;
    });
    render(<Page />);
    const bar = screen.getByRole("navigation");
    await act(() => new Promise((done) => requestAnimationFrame(() => done(undefined))));
    expect(bar.className).toContain("invisible");
    end = 0;
    fireEvent.scroll(window);
    await waitFor(() => expect(bar.className).not.toContain("invisible"));
    end = 900;
    fireEvent.scroll(window);
    await waitFor(() => expect(bar.className).toContain("invisible"));
    place.mockRestore();
  });

  it("goes to a section and marks its word", () => {
    render(<Page />);
    act(() => void fireEvent.click(screen.getByRole("link", { name: "Reviews" })));
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }));
    expect(screen.getByRole("link", { name: "Reviews" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
  });
});
