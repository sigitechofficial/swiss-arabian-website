import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { MegaProduct } from "@/features/home/constants/megaProducts";
import { SapilHeader } from "./SapilHeader";
import type { MenuItem } from "./shellData";

const product = (id: string, name: string): MegaProduct => ({
  id,
  name,
  slug: id,
  price: 99,
  currency: "AED",
  image: `https://img.test/${id}.png`,
});

// The Scent Society has nothing on sale in this market; Sarab has.
const LINEUPS: Record<string, MegaProduct[]> = {
  "/collections/the-scent-society": [],
  "/collections/sarab": [product("p1", "Sarab Sheer"), product("p2", "Sarab Glow")],
};

vi.mock("@/components/layout/useMenuShowcase", () => ({
  MENU_SHOWCASE_IMAGE_WIDTH: 152,
  useMenuShowcase: (href: string) => ({ products: LINEUPS[href] ?? [], waiting: false }),
}));
vi.mock("../shared/SapilShopperPrice", () => ({ SapilShopperPrice: () => <span>AED 99</span> }));
vi.mock("@/features/auth/components/SessionSwitch", () => ({ SessionSwitch: () => null }));

const MENU: MenuItem[] = [
  {
    id: "collections",
    label: "Collections",
    href: "/collections",
    options: [
      { id: "society", label: "The Scent Society", href: "/collections/the-scent-society" },
      { id: "sarab", label: "Sarab", href: "/collections/sarab" },
    ],
    columns: [],
  },
];

function renderHeader() {
  render(
    <SapilHeader
      logo={{ src: "/logo.svg", alt: "Sapil", width: 100, height: 40 }}
      menu={MENU}
      pathname="/"
      bagCount={0}
      session="signed-out"
      signIn={{ href: "/account/login", onClick: () => {} }}
      onOpenMenu={() => {}}
      onOpenSearch={() => {}}
      onOpenBag={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Collections/ }));
}

describe("SapilHeader dropdown (as Swiss Arabian's, owner 2026-12-31)", () => {
  it("lists the menu's links as text, without pastel chips", () => {
    renderHeader();
    const link = screen.getByRole("link", { name: "The Scent Society" });
    expect(link.getAttribute("href")).toContain("/collections/the-scent-society");
    expect(link.getAttribute("style")).toBeNull();
  });

  it("shows the products of the next collection when the first has none on sale", () => {
    renderHeader();
    expect(screen.getByText("Sarab Sheer")).toBeTruthy();
    expect(screen.getByText("Sarab Glow")).toBeTruthy();
  });
});
