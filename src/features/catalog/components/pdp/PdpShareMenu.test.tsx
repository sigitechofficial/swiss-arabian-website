import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PdpShareMenu } from "./PdpShare";

const props = { url: "https://shop.example/products/a", title: "A" };
const opener = () => screen.getByRole("button", { name: "Share this product" });

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "share");
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("PdpShareMenu (the share button beside the product name)", () => {
  it("opens the list of places, and Escape closes it and gives the button its focus back", () => {
    render(<PdpShareMenu {...props} />);
    expect(screen.queryByRole("list")).toBeNull();
    fireEvent.click(opener());
    expect(opener()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", expect.stringContaining("shop.example"));
    fireEvent.keyDown(screen.getByRole("link", { name: /WhatsApp/ }), { key: "Escape" });
    expect(screen.queryByRole("list")).toBeNull();
    expect(opener()).toHaveFocus();
  });

  it("closes on a press anywhere else", () => {
    render(<PdpShareMenu {...props} />);
    fireEvent.click(opener());
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("says when the link is copied", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<PdpShareMenu {...props} />);
    fireEvent.click(opener());
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByText("Link copied")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(props.url);
  });

  it("uses the phone's own share sheet where there is one", () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<PdpShareMenu {...props} />);
    fireEvent.click(opener());
    expect(share).toHaveBeenCalledWith({ title: props.title, url: props.url });
    expect(screen.queryByRole("list")).toBeNull();
  });
});
