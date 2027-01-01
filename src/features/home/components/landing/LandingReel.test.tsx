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

  it("the slider is exactly as wide as the reels it shows: three from tablets up, five from laptops up", () => {
    const { container } = render(<LandingReel />);
    const slider = reels(container)[0]!.parentElement!;
    expect(slider.className).toContain(
      "min-[750px]:max-w-[calc(var(--reel-w)*(var(--reel-shown)+0.28)+var(--reel-gap)*(var(--reel-shown)-1))]",
    );
    expect(slider.parentElement!.className).toContain(" [--reel-shown:3]");
    expect(slider.parentElement!.className).toContain("min-[1200px]:[--reel-shown:5]");
  });

  it("the centre film is sized by the visible screen, between a smallest and a largest height, always 9:16", () => {
    const { container } = render(<LandingReel />);
    const wrap = reels(container)[0]!.parentElement!.parentElement!;
    expect(wrap.className).toContain(" [--reel-film:clamp(340px,100svh-11.5rem,560px)]");
    expect(wrap.className).toContain("min-[750px]:[--reel-film:clamp(320px,100svh-16.75rem,700px)]");
    expect(reels(container)[0]!.querySelector("video")!.parentElement!.className).toContain("aspect-[9/16]");
  });

  it("the reels beside the centre one move out as it grows, so every space is the same", () => {
    const { container } = render(<LandingReel />);
    const all = reels(container);
    const centre = all.findIndex((reel) => reel.dataset.active === "true");
    expect(all[centre]!.dataset.side).toBeUndefined();
    expect(all[centre - 1]!.dataset.side).toBe("before");
    expect(all[centre + 1]!.dataset.side).toBe("after");
  });

  it("a single film stands in the middle of the row", () => {
    const rest = slides.splice(1);
    const { container } = render(<LandingReel />);
    slides.push(...rest);
    expect(reels(container)).toHaveLength(1);
    expect(reels(container)[0]!.parentElement!.className).toContain("justify-center");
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

  it("asks for each film once: the centre one and its two neighbours, not their copies in the loop", async () => {
    const { container } = render(<LandingReel />);
    await near(true);
    const ready = films(container).filter((film) => film.preload === "metadata");
    expect(ready.map((film) => film.getAttribute("src")?.slice(-5))).toEqual(["B.mp4", "C.mp4", "D.mp4"]);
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

  it("the whole film answers a click: the centre one pauses, a side one comes to the centre", async () => {
    const { container } = render(<LandingReel />);
    await onScreen(true);
    Object.defineProperty(centre(container), "paused", { value: false });
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    fireEvent.click(centre(container));
    expect(pause.mock.contexts).toEqual([centre(container)]);
    const scrollTo = vi.mocked(Element.prototype.scrollTo);
    scrollTo.mockClear();
    const side = container.querySelector<HTMLVideoElement>('article[data-side="after"] video')!;
    fireEvent.click(side);
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it("a side film plays while the mouse rests on it, the centre one waits and plays again after", async () => {
    const { container } = render(<LandingReel />);
    await onScreen(true);
    const middle = centre(container);
    Object.defineProperty(middle, "paused", { value: false, configurable: true });
    const side = container.querySelector<HTMLVideoElement>('article[data-side="after"] video')!;
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    play.mockClear();
    pause.mockClear();
    fireEvent.pointerEnter(side, { pointerType: "mouse" });
    expect(pause.mock.contexts).toEqual([middle]);
    expect(play.mock.contexts).toEqual([side]);
    expect(side.muted).toBe(true);
    play.mockClear();
    pause.mockClear();
    fireEvent.pointerLeave(side, { pointerType: "mouse" });
    expect(pause.mock.contexts).toEqual([side]);
    expect(play.mock.contexts).toEqual([middle]);
  });

  it("touch has no hover preview: a tap brings the film to the centre instead", async () => {
    const { container } = render(<LandingReel />);
    await onScreen(true);
    const side = container.querySelector<HTMLVideoElement>('article[data-side="after"] video')!;
    play.mockClear();
    fireEvent.pointerEnter(side, { pointerType: "touch" });
    expect(play).not.toHaveBeenCalled();
  });
});
