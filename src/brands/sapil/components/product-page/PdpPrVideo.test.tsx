import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PdpPrVideo } from "./PdpPrVideo";

const props = { video: { url: "/v.mp4", name: "v.mp4" }, title: "Oud", resetKey: "oud", onError: vi.fn() };
const openButton = () => screen.getByRole("button", { name: "Watch the Oud video" });

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe("Sapil's floating product video", () => {
  it("plays open when the page opens; closing folds it into the button, which opens it again", () => {
    const { container } = render(<PdpPrVideo {...props} />);
    expect(container.querySelector("video")?.getAttribute("src")).toBe("/v.mp4");
    fireEvent.click(screen.getByRole("button", { name: "Close video" }));
    expect(container.querySelector("video")).toBeNull();
    fireEvent.click(openButton());
    expect(container.querySelector("video")?.getAttribute("src")).toBe("/v.mp4");
  });

  it("shows the product's photo on the folded button, in a small size", () => {
    const { container } = render(<PdpPrVideo {...props} poster="https://cdn.shopify.com/s/files/oud.jpg" />);
    fireEvent.click(screen.getByRole("button", { name: "Close video" }));
    const photo = container.querySelector<HTMLImageElement>('[data-sapil="pr-video"] img');
    expect(decodeURIComponent(photo?.src ?? "")).toContain("oud.jpg");
    expect(photo?.sizes).toBe("56px");
  });

  it("a shopper who closed it keeps it folded on the next product of the visit", () => {
    const { container, rerender } = render(<PdpPrVideo {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Close video" }));
    rerender(<PdpPrVideo {...props} resetKey="musk" title="Musk" />);
    expect(container.querySelector("video")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Watch the Musk video" }));
    rerender(<PdpPrVideo {...props} resetKey="amber" title="Amber" />);
    expect(container.querySelector("video")).not.toBeNull();
  });

  const withBuyRow = (rowLeft: number, rowRight: number) => {
    // jsdom: a 1024px wide window; the player 150px wide at the bottom, the row at its height.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return this.getAttribute("data-sapil") === "buy-row"
        ? new DOMRect(rowLeft, 500, rowRight - rowLeft, 48)
        : new DOMRect(854, 400, 150, 207);
    });
    vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
      run(0);
      return 1;
    });
    const row = document.createElement("div");
    row.setAttribute("data-sapil", "buy-row");
    document.body.appendChild(row);
    return () => {
      row.remove();
      vi.unstubAllGlobals();
    };
  };

  it("takes the other bottom corner while its own would cover Add to bag", () => {
    const done = withBuyRow(560, 1000);
    const { container } = render(<PdpPrVideo {...props} />);
    const player = container.querySelector('[data-sapil="pr-video"]');
    expect(player?.className).toContain("start-[20px]");
    expect(player?.hasAttribute("inert")).toBe(false);
    done();
  });

  it("steps aside when both corners would cover Add to bag", () => {
    const done = withBuyRow(16, 1008);
    const { container } = render(<PdpPrVideo {...props} />);
    expect(container.querySelector('[data-sapil="pr-video"]')?.hasAttribute("inert")).toBe(true);
    done();
  });
});
