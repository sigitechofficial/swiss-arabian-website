import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PdpPrVideo } from "./PdpPrVideo";

const props = { video: { url: "/v.mp4", name: "v.mp4" }, title: "Oud", resetKey: "oud", onError: vi.fn() };
const openButton = () => screen.getByRole("button", { name: "Watch the Oud video" });

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe("floating product video (owner 2026-12-31, as on Sapil)", () => {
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
    const photo = container.querySelector<HTMLImageElement>('[data-pdp="pr-video"] img');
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

  it("stays open in the end corner, even beside Add to bag", () => {
    const row = document.createElement("div");
    row.setAttribute("data-pdp-buy-slot", "");
    document.body.appendChild(row);
    const { container } = render(<PdpPrVideo {...props} />);
    const player = container.querySelector('[data-pdp="pr-video"]');
    expect(player?.hasAttribute("inert")).toBe(false);
    expect(player?.className).toContain("end-[20px]");
    expect(player?.className).not.toContain("start-[20px]");
    row.remove();
  });
});
