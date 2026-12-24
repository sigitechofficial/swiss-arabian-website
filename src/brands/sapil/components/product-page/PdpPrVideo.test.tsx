import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PdpPrVideo } from "./PdpPrVideo";

const props = { video: { url: "/v.mp4", name: "v.mp4" }, title: "Oud", resetKey: "oud", onError: vi.fn() };
const openButton = () => screen.getByRole("button", { name: "Watch the Oud video" });

afterEach(() => vi.restoreAllMocks());

describe("Sapil's floating product video", () => {
  it("downloads no film until the shopper taps; closing folds it again", () => {
    const { container } = render(<PdpPrVideo {...props} />);
    expect(container.querySelector("video")).toBeNull();
    fireEvent.click(openButton());
    expect(container.querySelector("video")?.getAttribute("src")).toBe("/v.mp4");
    fireEvent.click(screen.getByRole("button", { name: "Close video" }));
    expect(container.querySelector("video")).toBeNull();
    expect(openButton()).toBeTruthy();
  });

  it("shows the product's photo on the button, in a small size", () => {
    const { container } = render(<PdpPrVideo {...props} poster="https://cdn.shopify.com/s/files/oud.jpg" />);
    const photo = container.querySelector<HTMLImageElement>('[data-sapil="pr-video"] img');
    expect(decodeURIComponent(photo?.src ?? "")).toContain("oud.jpg");
    expect(photo?.sizes).toBe("56px");
  });

  it("folds again on another product", () => {
    const { container, rerender } = render(<PdpPrVideo {...props} />);
    fireEvent.click(openButton());
    rerender(<PdpPrVideo {...props} resetKey="musk" title="Musk" />);
    expect(container.querySelector("video")).toBeNull();
  });

  it("the button steps aside while it would cover Add to bag", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 40));
    vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
      run(0);
      return 1;
    });
    const row = document.createElement("div");
    row.setAttribute("data-sapil", "buy-row");
    document.body.appendChild(row);
    const { container } = render(<PdpPrVideo {...props} />);
    expect(container.querySelector('[data-sapil="pr-video"]')?.hasAttribute("inert")).toBe(true);
    row.remove();
    vi.unstubAllGlobals();
  });
});
