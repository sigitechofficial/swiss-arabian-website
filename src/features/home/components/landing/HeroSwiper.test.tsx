import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { HeroSwiper } from "./HeroSwiper";

const slide = (id: string, href?: string) => ({
  id,
  image: `/img/${id}.jpg`,
  alt: `Banner ${id}`,
  objectPosition: "center",
  ...(href ? { href } : {}),
});

describe("home hero slides (UAE-G826)", () => {
  const slides = [slide("a", "/collections/new"), slide("b", "/collections/sale"), slide("c")];

  it("shows where it is with a dot per slide, on every screen size", () => {
    render(<HeroSwiper slides={slides} autoplay={false} />);
    const dots = screen.getAllByRole("button", { name: /Show slide/ });
    expect(dots).toHaveLength(3);
    expect(dots[0]).toHaveAttribute("aria-current", "true");
    fireEvent.click(dots[1]!);
    expect(screen.getAllByRole("button", { name: /Show slide/ })[1]).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Banner b" })).toHaveAttribute("href", "/collections/sale");
  });

  it("changes slide with a sideways swipe, not a vertical scroll", () => {
    const { container } = render(<HeroSwiper slides={slides} autoplay={false} />);
    const swiper = container.firstElementChild as HTMLElement;
    fireEvent.touchStart(swiper, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchEnd(swiper, { changedTouches: [{ clientX: 150, clientY: 210 }] });
    expect(screen.getAllByRole("button", { name: /Show slide/ })[1]).toHaveAttribute("aria-current", "true");
    fireEvent.touchStart(swiper, { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchEnd(swiper, { changedTouches: [{ clientX: 170, clientY: 400 }] });
    expect(screen.getAllByRole("button", { name: /Show slide/ })[1]).toHaveAttribute("aria-current", "true");
  });

  it("lets a touch user stop the slideshow and start it again (UAE-G881)", () => {
    vi.useFakeTimers();
    try {
      render(<HeroSwiper slides={slides} autoplayIntervalMs={3000} />);
      const current = () =>
        screen.getAllByRole("button", { name: /Show slide/ }).findIndex((dot) => dot.getAttribute("aria-current") === "true");
      act(() => vi.advanceTimersByTime(3000));
      expect(current()).toBe(1);
      fireEvent.click(screen.getByRole("button", { name: "Pause the slideshow" }));
      act(() => vi.advanceTimersByTime(9000));
      expect(current()).toBe(1);
      fireEvent.click(screen.getByRole("button", { name: "Play the slideshow" }));
      act(() => vi.advanceTimersByTime(3000));
      expect(current()).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("has no dots for a single banner", () => {
    render(<HeroSwiper slides={[slide("a", "/x")]} autoplay={false} />);
    expect(screen.queryAllByRole("button", { name: /Show slide/ })).toHaveLength(0);
  });
});
