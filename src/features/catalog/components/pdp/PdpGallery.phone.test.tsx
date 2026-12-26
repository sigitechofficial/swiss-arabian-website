import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PdpGallery } from "./PdpGallery";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string) => key,
}));

/**
 * On phones the pictures are a strip to swipe, the next one partly in view, with a "1 / 15" counter
 * (owner, 2026-12-26; dots before that, C88).
 */
describe("PdpGallery on phones", () => {
  const images = ["/a.jpg", "/b.jpg", "/c.jpg", "/d.jpg", "/e.jpg"];
  const show = (list = images) =>
    render(<PdpGallery images={list} title="Oud" resetKey="oud" onImageError={vi.fn()} />);
  const counter = (container: HTMLElement) => container.querySelector("bdi");
  const large = (container: HTMLElement) =>
    [...container.querySelectorAll("img[width='1000']")].map((img) => img.getAttribute("alt"));

  /** A 375px strip of 320px slides, laid out as the browser would; `sign` is -1 in Arabic. */
  function layOut(container: HTMLElement, sign = 1) {
    const track = container.querySelector<HTMLElement>("ul")!;
    const slides = [...track.children] as HTMLElement[];
    Object.defineProperty(track, "clientWidth", { value: 375 });
    Object.defineProperty(track, "scrollWidth", { value: slides.length * 320 });
    slides.forEach((slide, index) => Object.defineProperty(slide, "offsetLeft", { value: sign * index * 320 }));
    const scrollTo = vi.fn();
    track.scrollTo = scrollTo as never;
    const swipeTo = (left: number) => {
      track.scrollLeft = left;
      fireEvent.scroll(track);
    };
    return { track, scrollTo, swipeTo };
  }

  it("counts the pictures in Latin digits, left to right, and follows the swipe to the last one", () => {
    const { container } = show();
    const { swipeTo } = layOut(container);
    expect(counter(container)).toHaveTextContent("1 / 5");
    expect(counter(container)).toHaveAttribute("dir", "ltr");
    swipeTo(330);
    expect(counter(container)).toHaveTextContent("2 / 5");
    // The last picture stands at the end edge, short of its own start.
    swipeTo(5 * 320 - 375);
    expect(counter(container)).toHaveTextContent("5 / 5");
  });

  it("follows the swipe in Arabic, where the strip runs to the left", () => {
    const { container } = show();
    const { track, swipeTo, scrollTo } = layOut(container, -1);
    track.style.direction = "rtl";
    swipeTo(-640);
    expect(counter(container)).toHaveTextContent("3 / 5");
    fireEvent.click(screen.getByRole("button", { name: "Oud – image 4 of 5" }));
    expect(scrollTo).toHaveBeenLastCalledWith({ left: -960, behavior: "smooth" });
  });

  it("has a named button on every picture, and a tap on the next one goes to it", () => {
    const { container } = show();
    const { scrollTo } = layOut(container);
    const buttons = screen.getAllByRole("button", { name: /Oud – image \d of 5/ });
    expect(buttons).toHaveLength(5);
    expect(buttons[0]).toHaveAttribute("aria-current", "true");
    fireEvent.click(buttons[1]!);
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 320, behavior: "smooth" });
  });

  it("holds only the pictures near the current one", () => {
    const { container } = show();
    const { swipeTo } = layOut(container);
    expect(large(container)).toEqual(["Oud – image 1 of 5", "Oud – image 2 of 5", "Oud – image 3 of 5"]);
    swipeTo(5 * 320 - 375);
    expect(large(container)).toEqual(["Oud – image 3 of 5", "Oud – image 4 of 5", "Oud – image 5 of 5"]);
  });

  it("shows one picture at full width, without a counter or buttons", () => {
    const { container } = show(["/a.jpg"]);
    expect(counter(container)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector("ul")).toHaveClass("contents");
  });

  it("shows a product without a photo on the frame's own ground, which the breadcrumb row joins", () => {
    const { container } = render(<PdpGallery images={[]} title="Oud" resetKey="oud" onImageError={vi.fn()} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("span[aria-hidden=true].aspect-square")).toHaveClass("max-[767px]:bg-none!");
  });
});
