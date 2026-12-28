import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSignInLink } from "./useSignInLink";

const nav = vi.hoisted(() => ({ pathname: "/", push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname, useRouter: () => ({ push: nav.push }) }));

const hrefOn = (pathname: string) => {
  nav.pathname = pathname;
  return renderHook(() => useSignInLink()).result.current.href;
};

afterEach(() => window.history.replaceState(null, "", "/"));

describe("useSignInLink", () => {
  it("writes the same link on the server (internal path) as in the browser (626)", () => {
    for (const [internal, seen] of [
      ["/sp.localhost__3045/en/blog", "/blog"],
      ["/sp.localhost__3045/ar/blog", "/ar/blog"],
      ["/swissarabian.com~KSA/ar/faq", "/~KSA/ar/faq"],
    ]) {
      expect(hrefOn(internal)).toBe(hrefOn(seen));
      expect(hrefOn(internal)).toBe(`/login?returnTo=${encodeURIComponent(seen)}`);
    }
  });

  it("adds the query and section at click time", () => {
    nav.pathname = "/ar/blog";
    window.history.replaceState(null, "", "/ar/blog?topic=oud#new");
    const { onClick } = renderHook(() => useSignInLink()).result.current;
    const event = { button: 0, defaultPrevented: false, preventDefault: vi.fn() };
    onClick(event as never);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(nav.push).toHaveBeenCalledWith(`/ar/login?returnTo=${encodeURIComponent("/ar/blog?topic=oud#new")}`);
  });
});
