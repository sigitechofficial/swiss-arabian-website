import { act, fireEvent, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/collections/perfumes" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

import { NavigationProgress, startsPageChange } from "./NavigationProgress";

function link(href: string, attrs: Record<string, string> = {}) {
  const a = document.createElement("a");
  a.href = href;
  for (const [k, v] of Object.entries(attrs)) a.setAttribute(k, v);
  a.textContent = "go";
  document.body.append(a);
  return a;
}

describe("navigation progress (UAE-G850)", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    window.history.replaceState(null, "", "/collections/perfumes");
    nav.pathname = "/collections/perfumes";
  });

  it("starts on a plain tap to another page of the site, not on new tabs, downloads, anchors or other sites", () => {
    const tap = (a: HTMLAnchorElement, init: MouseEventInit = {}) => {
      let result = false;
      a.addEventListener("click", (event) => { result = startsPageChange(event, window.location); event.preventDefault(); }, { once: true });
      a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init }));
      return result;
    };
    expect(tap(link("/products/gharam"))).toBe(true);
    expect(tap(link("/products/gharam"), { metaKey: true })).toBe(false);
    expect(tap(link("/products/gharam", { target: "_blank" }))).toBe(false);
    expect(tap(link("/catalogue.pdf", { download: "" }))).toBe(false);
    expect(tap(link("/collections/perfumes?page=2"))).toBe(false);
    expect(tap(link("#reviews"))).toBe(false);
    expect(tap(link("https://elsewhere.test/x"))).toBe(false);
  });

  it("shows from the tap until the new page's address", () => {
    const view = render(<NavigationProgress />);
    expect(document.querySelector("[data-navigation-progress]")).toBeNull();
    const a = link("/products/gharam");
    act(() => {
      fireEvent.click(a);
    });
    expect(document.querySelector("[data-navigation-progress]")).not.toBeNull();
    nav.pathname = "/products/gharam";
    view.rerender(<NavigationProgress />);
    expect(document.querySelector("[data-navigation-progress]")).toBeNull();
  });
});
