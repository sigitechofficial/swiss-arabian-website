import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PdpGallery, PDP_HERO_SIZES } from "./PdpGallery";

const images = ["https://cdn.shopify.com/s/files/a.jpg", "https://cdn.shopify.com/s/files/b.jpg"];

/** The large image (thumbnails are 160px). */
function hero(alt: string): HTMLElement {
  const found = screen.getAllByAltText(alt).find((img) => img.getAttribute("width") === "1000");
  if (!found) throw new Error(`no hero image "${alt}"`);
  return found;
}

describe("PdpGallery hero image (UAE-G367)", () => {
  it("sizes the first image to its drawn width and loads it first", () => {
    render(<PdpGallery images={images} title="Oud" resetKey="p1" onImageError={vi.fn()} />);
    expect(hero("Oud – image 1 of 2")).toHaveAttribute("sizes", PDP_HERO_SIZES);
    expect(hero("Oud – image 1 of 2")).toHaveAttribute("fetchpriority", "high");
  });

  it("does not raise the priority of an image the shopper picks later", () => {
    render(<PdpGallery images={images} title="Oud" resetKey="p1" onImageError={vi.fn()} />);
    fireEvent.click(screen.getAllByRole("tab")[1]!);
    expect(hero("Oud – image 2 of 2")).not.toHaveAttribute("fetchpriority");
  });
});
