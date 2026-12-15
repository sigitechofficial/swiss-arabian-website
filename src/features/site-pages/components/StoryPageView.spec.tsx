import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { storySectionsFromHtml } from "../utils/storySections";
import { StoryPageView } from "./StoryPageView";

vi.mock("next/navigation", () => ({
  usePathname: () => "/our-story",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const story = storySectionsFromHtml(
  '<div><p><img src="https://cdn.example.test/wide.webp" alt="Our story"></p></div>' +
    '<div><p><img src="https://cdn.example.test/square.webp" alt="Our story (phone)"></p></div>' +
    '<div><p><img src="https://cdn.example.test/a.webp" alt="Chairman"></p><h4>SINCE 1974</h4><p>First house.</p></div>' +
    '<div><p><img src="https://cdn.example.test/b.webp" alt="Bottle"></p><h4>FRAGRANCES</h4><p>Two worlds.</p></div>' +
    "<div><h4>WHO WE ARE</h4><p>Our name is our promise.</p></div>",
)!;

describe("StoryPageView (/our-story)", () => {
  it("one page heading; the wide banner on larger screens, the square one on phones", () => {
    render(<StoryPageView title="OUR STORY" content={story} />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["OUR STORY"]);
    expect(screen.getByRole("img", { name: "Our story" }).parentElement?.closest("div")).toHaveClass("max-sm:hidden");
    expect(screen.getByRole("img", { name: "Our story (phone)" }).parentElement?.closest("div")).toHaveClass("sm:hidden");
  });

  it("chapters as titled sections with sides alternating, a text-only chapter as the closing card", () => {
    render(<StoryPageView title="OUR STORY" content={story} />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "SINCE 1974",
      "FRAGRANCES",
      "WHO WE ARE",
    ]);
    expect(screen.getByRole("img", { name: "Bottle" }).parentElement?.closest("div")).toHaveClass("md:order-2");
    expect(screen.getByText("Our name is our promise.").closest("section")).toHaveClass("bg-white");
  });
});
