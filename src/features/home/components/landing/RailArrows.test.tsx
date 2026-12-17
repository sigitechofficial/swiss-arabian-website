import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RailArrows } from "./RailArrows";

function railOf(scrollWidth: number, direction: "ltr" | "rtl" = "ltr") {
  const rail = document.createElement("ul");
  rail.style.direction = direction;
  Object.defineProperties(rail, {
    clientWidth: { value: 300 },
    scrollWidth: { value: scrollWidth },
  });
  rail.scrollBy = vi.fn() as unknown as typeof rail.scrollBy;
  document.body.append(rail);
  const ref = createRef<HTMLElement>() as { current: HTMLElement | null };
  ref.current = rail;
  render(<RailArrows railRef={ref} previousLabel="Previous" nextLabel="Next" />);
  const scrollTo = (left: number) => {
    rail.scrollLeft = left;
    fireEvent.scroll(rail);
  };
  return { rail, scrollTo };
}

const previous = () => screen.getByRole("button", { name: "Previous" });
const next = () => screen.getByRole("button", { name: "Next" });

describe("RailArrows", () => {
  afterEach(() => document.body.replaceChildren());

  it("shows nothing while every card fits", () => {
    railOf(300);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("turns off the arrow that has nowhere to go", () => {
    const { scrollTo } = railOf(900);
    expect(previous()).toBeDisabled();
    expect(next()).toBeEnabled();
    scrollTo(300);
    expect(previous()).toBeEnabled();
    expect(next()).toBeEnabled();
    scrollTo(599);
    expect(next()).toBeDisabled();
  });

  it("moves towards the later cards in right-to-left rows too", () => {
    const { rail, scrollTo } = railOf(900, "rtl");
    fireEvent.click(next());
    expect(rail.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: -320 }));
    scrollTo(-600);
    expect(next()).toBeDisabled();
    expect(previous()).toBeEnabled();
  });
});
