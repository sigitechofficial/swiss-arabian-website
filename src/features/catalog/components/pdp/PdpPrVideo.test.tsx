import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const media = vi.hoisted(() => ({ phone: true }));
vi.mock("@/hooks/useMediaQuery", () => ({ useMediaQuery: () => media.phone }));

import { PdpPrVideo } from "./PdpPrVideo";

const props = { video: { url: "/v.mp4", name: "v.mp4" }, title: "Oud", resetKey: "oud", onError: vi.fn() };

beforeEach(() => {
  media.phone = true;
});

describe("floating product video (UAE-G839)", () => {
  it("starts folded on a phone and opens on a tap; closing folds it again", async () => {
    const { container } = render(<PdpPrVideo {...props} />);
    expect(container.querySelector("video")).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Watch the Oud video" }));
    expect(container.querySelector("video")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Close video" }));
    expect(await screen.findByRole("button", { name: "Watch the Oud video" })).toBeTruthy();
  });

  it("starts folded on wider screens too, so it never covers Add to bag (QA-8); opens in the slot", async () => {
    media.phone = false;
    const { container } = render(<PdpPrVideo {...props} />);
    expect(container.querySelector("video")).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Watch the Oud video" }));
    const frame = container.querySelector("video")?.parentElement as HTMLElement;
    expect(frame).not.toBeNull();
    expect(frame.style.bottom).toContain("--sa-bottom-bar");
    expect(frame.className).toContain("end-4");
  });

  it("stays away while the buy box is on screen (QA-8 at 1280x800)", () => {
    const slot = document.createElement("div");
    slot.setAttribute("data-pdp-buy-slot", "");
    document.body.appendChild(slot);
    const observe = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(private readonly callback: (entries: { isIntersecting: boolean }[]) => void) {}
        observe() {
          observe();
          this.callback([{ isIntersecting: true }]);
        }
        disconnect() {}
      },
    );
    render(<PdpPrVideo {...props} />);
    expect(observe).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Watch the Oud video" })).toBeNull();
    vi.unstubAllGlobals();
    slot.remove();
  });
});
