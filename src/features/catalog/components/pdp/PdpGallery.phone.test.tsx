import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PdpGallery } from "./PdpGallery";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string) => key,
}));

/** C88: on phones the picture swipes, with one dot per picture (no thumbnail column). */
describe("PdpGallery on phones (C88)", () => {
  const images = ["/a.jpg", "/b.jpg", "/c.jpg"];
  // The dots: the tab list without pictures (the thumbnails are hidden on phones by CSS).
  const dots = () =>
    within(
      screen
        .getAllByRole("tablist")
        .find((list) => !list.querySelector("img"))!,
    );
  const selected = () =>
    dots()
      .getAllByRole("tab")
      .filter((tab) => tab.getAttribute("aria-selected") === "true")
      .map((tab) => tab.getAttribute("aria-label"));

  function swipe(from: number, to: number) {
    // The main picture: the gallery picture that is not inside a thumbnail tab.
    const picture = screen
      .getAllByAltText(/Oud – image \d of 3/)
      .find((img) => !img.closest("[role=tab]"))!;
    const hero = picture.closest("div")!.parentElement!;
    fireEvent.touchStart(hero, { touches: [{ clientX: from }] });
    fireEvent.touchEnd(hero, { changedTouches: [{ clientX: to }] });
  }

  it("has one dot per picture, and a dot shows its picture", () => {
    render(
      <PdpGallery
        images={images}
        title="Oud"
        resetKey="oud"
        onImageError={vi.fn()}
      />,
    );
    expect(selected()).toEqual(["Oud – image 1 of 3"]);
    fireEvent.click(dots().getByRole("tab", { name: "Oud – image 3 of 3" }));
    expect(selected()).toEqual(["Oud – image 3 of 3"]);
  });

  it("swipes to the next picture and back, ignoring a short touch", () => {
    render(
      <PdpGallery
        images={images}
        title="Oud"
        resetKey="oud"
        onImageError={vi.fn()}
      />,
    );
    swipe(300, 290);
    expect(selected()).toEqual(["Oud – image 1 of 3"]);
    swipe(300, 100);
    expect(selected()).toEqual(["Oud – image 2 of 3"]);
  });
});
