import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LandingReel } from "./LandingReel";

const slides = ["A", "B", "C", "D", "E"].map((name, i) => ({
  productId: name,
  variantId: null,
  sku: name,
  slug: name.toLowerCase(),
  name: `Scent ${name}`,
  image: null,
  video: { url: `https://cdn.example.test/${name}.mp4`, name: null },
  priceSummary: null,
  isSellable: true,
  isVisible: true,
  sortOrder: i,
}));
vi.mock("@/features/merchandising", () => ({
  useShopableVideo: () => ({ slides, sectionTitle: "Watch & Shop!", isReady: true }),
}));
vi.mock("@/features/catalog/components/ShopperPrice", () => ({ ShopperPrice: () => <span data-testid="price" /> }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({}) }));

const play = vi.fn(async () => {});
beforeEach(() => {
  play.mockClear();
  HTMLMediaElement.prototype.play = play;
  HTMLMediaElement.prototype.pause = vi.fn();
  Element.prototype.scrollTo = vi.fn() as unknown as typeof Element.prototype.scrollTo;
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    run(0);
    return 0;
  });
});
afterEach(() => vi.unstubAllGlobals());

const reels = (root: HTMLElement) => [...root.querySelectorAll("article")];
const films = (root: HTMLElement) => [...root.querySelectorAll("video")];

describe("LandingReel: three at a time, the centre one large and playing", () => {
  it("only the centred reel is enlarged and played", async () => {
    const { container } = render(<LandingReel />);
    await act(async () => {});
    const active = reels(container).filter((reel) => reel.dataset.active === "true");
    expect(active).toHaveLength(1);
    expect(active[0]).toHaveTextContent("Scent C");
    expect(play).toHaveBeenCalledTimes(1);
    expect(play.mock.contexts[0]).toBe(active[0]!.querySelector("video"));
  });

  it("the slider is exactly three reels wide from tablets up", () => {
    const { container } = render(<LandingReel />);
    const slider = reels(container)[0]!.parentElement!;
    expect(slider.className).toContain("min-[750px]:max-w-[calc(var(--reel-w)*3+var(--reel-gap)*2)]");
  });

  it("has the design's size from tablets up: 306px beside, as tall as the screen allows, at most 9:16", () => {
    const { container } = render(<LandingReel />);
    const slider = reels(container)[0]!.parentElement!;
    expect(slider.parentElement!.className).toContain("min-[750px]:[--reel-w:min(306px,");
    expect(slider.parentElement!.className).toContain("min(calc((100svh-8.45rem)/1.28),calc(var(--reel-w)*16/9))");
    expect(reels(container)[0]!.firstElementChild!.className).toContain("min-[750px]:h-[var(--reel-h)]");
  });

  it("lets a long old price go to the next line instead of out of the card", () => {
    render(<LandingReel />);
    const line = screen.getAllByTestId("price")[0]!.parentElement!;
    expect(line.className).toContain("flex-wrap");
    expect(line.className).not.toContain("whitespace-nowrap");
  });

  it("a reel at the side shows its film's opening frame, not the product photo", async () => {
    const { container } = render(<LandingReel />);
    await waitFor(() => expect(films(container).some((film) => film.preload === "metadata")).toBe(true));
    const ready = films(container).filter((film) => film.preload === "metadata");
    expect(new Set(ready.map((film) => film.getAttribute("src")?.slice(-5)))).toEqual(
      new Set(["B.mp4", "C.mp4", "D.mp4"]),
    );
    fireEvent.loadedMetadata(ready[0]!);
    expect(ready[0]!.currentTime).toBeCloseTo(0.1);
  });

  it("has arrows to bring in the others", () => {
    render(<LandingReel />);
    expect(screen.getByRole("button", { name: "Next video" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous video" })).toBeInTheDocument();
  });
});

describe("LandingReel: films are only for shoppers who reach the row", () => {
  type Watch = { report: (isIntersecting: boolean) => void; options?: IntersectionObserverInit };
  let watches: Watch[] = [];
  beforeEach(() => {
    watches = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void, options?: IntersectionObserverInit) {
          watches.push({ report: (isIntersecting) => callback([{ isIntersecting }]), options });
        }
        observe() {}
        disconnect() {}
      },
    );
  });
  const near = (is: boolean) => act(async () => watches.find((w) => w.options?.rootMargin)!.report(is));
  const onScreen = (is: boolean) => act(async () => watches.find((w) => w.options?.threshold)!.report(is));
  const centre = (root: HTMLElement) => root.querySelector<HTMLVideoElement>('article[data-active="true"] video')!;

  it("downloads and plays nothing while the row is far down the page", async () => {
    const { container } = render(<LandingReel />);
    await near(false);
    await onScreen(false);
    expect(films(container).every((film) => film.preload === "none")).toBe(true);
    expect(play).not.toHaveBeenCalled();
  });

  it("loads when the row is close, plays when it is on screen, and pauses when it leaves", async () => {
    const { container } = render(<LandingReel />);
    await near(true);
    expect(films(container).some((film) => film.preload === "metadata")).toBe(true);
    expect(play).not.toHaveBeenCalled();
    await onScreen(true);
    expect(play).toHaveBeenCalledTimes(1);
    expect(play.mock.contexts[0]).toBe(centre(container));
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    await onScreen(false);
    expect(pause.mock.contexts).toEqual([centre(container)]);
  });

  it("does not start a film again that the shopper paused", async () => {
    const { container } = render(<LandingReel />);
    await onScreen(true);
    Object.defineProperty(centre(container), "paused", { value: false });
    fireEvent.click(container.querySelector('article[data-active="true"] button')!);
    play.mockClear();
    await onScreen(false);
    await onScreen(true);
    expect(play).not.toHaveBeenCalled();
  });
});
