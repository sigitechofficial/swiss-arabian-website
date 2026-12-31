import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NavbarSearchDropdown } from "./NavbarSearchDropdown";

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));
vi.mock("@/lib/brand", () => ({ getBrand: () => ({ catalog: { newInCollection: "new-launches" } }) }));
const search = vi.hoisted(() => ({ state: { products: [], isSearching: false, isSettled: false, isError: false } }));
vi.mock("@/features/search", () => ({
  useCatalogSearch: () => search.state,
  SEARCH_MIN_QUERY_LENGTH: 2,
}));
vi.mock("@/features/search/hooks/useSearchShortcuts", () => ({ useSearchShortcuts: () => [] }));
vi.mock("@/features/search/hooks/useNewLaunchesPreview", () => ({ useNewLaunchesPreview: () => [] }));
vi.mock("@/features/search/hooks/useRecentSearches", () => ({
  useRecentSearches: () => ({ items: [], remember: vi.fn() }),
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, onClick }: React.ComponentProps<"a">) => (
    <a href={href} onClick={onClick}>
      {children}
    </a>
  ),
}));

/**
 * Azure dev, 2026-12-24: with the page scrolled to its end, the results and "New in" ran past the
 * bottom of the screen under the sticky header and could not be reached. The panel scrolls inside the
 * room left below it, measured again when the window changes.
 */
describe("NavbarSearchDropdown", () => {
  afterEach(() => vi.restoreAllMocks());

  it("scrolls inside the room below the panel, never past the screen", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 76 } as DOMRect);
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 600 });
    render(<NavbarSearchDropdown />);
    fireEvent.focus(screen.getByRole("combobox"));

    const scroll = document.querySelector<HTMLElement>("[data-search-drop-scroll]");
    expect(scroll).not.toBeNull();
    expect(scroll?.className).toContain("overflow-y-auto");
    expect(scroll?.className).toContain("overscroll-contain");
    // 600 px screen − 76 px top − 16 px margin.
    expect(scroll?.style.maxHeight).toBe("508px");

    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(scroll?.style.maxHeight).toBe("708px");
  });

  it("keeps a usable height on a very short screen", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 300 } as DOMRect);
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 360 });
    render(<NavbarSearchDropdown />);
    fireEvent.focus(screen.getByRole("combobox"));
    expect(document.querySelector<HTMLElement>("[data-search-drop-scroll]")?.style.maxHeight).toBe("160px");
  });

  it.each([
    ["still searching", { isSearching: true }, "search.searching"],
    ["the search failed", { isError: true }, "search.unreachable"],
    ["the server found nothing", { isSettled: true }, "search.drop.empty"],
  ])("says so when %s", (_name, state, message) => {
    search.state = { products: [], isSearching: false, isSettled: false, isError: false, ...state };
    render(<NavbarSearchDropdown />);
    fireEvent.focus(screen.getByRole("combobox"));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "oud" } });
    expect(screen.getByRole("status")).toHaveTextContent(message);
  });

  it("closes when Tab moves on past it", () => {
    render(<><NavbarSearchDropdown /><button type="button">next</button></>);
    const box = screen.getByRole("combobox");
    fireEvent.focus(box);
    expect(document.querySelector("[data-search-drop-scroll]")).not.toBeNull();
    fireEvent.blur(box, { relatedTarget: screen.getByRole("button", { name: "next" }) });
    expect(document.querySelector("[data-search-drop-scroll]")).toBeNull();
  });
});
