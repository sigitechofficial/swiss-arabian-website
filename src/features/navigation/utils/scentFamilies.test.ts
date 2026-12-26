import { describe, expect, it } from "vitest";
import type { NavItem } from "../types/navigation";
import { scentFamilyName } from "./scentFamilies";

const collection = (slug: string, label: string): NavItem => ({
  id: slug,
  label,
  slug,
  type: "COLLECTION",
  href: `/collections/${slug}`,
});
const heading = (label: string, children: NavItem[], listsScentFamilies?: boolean): NavItem => ({
  id: label,
  label,
  slug: null,
  type: "GROUP_HEADER",
  href: null,
  listsScentFamilies,
  children,
});
const menu: NavItem[] = [
  {
    ...collection("perfumes", "PERFUMES"),
    children: [
      heading("TYPE", [collection("men", "MEN")]),
      heading("Our houses", [collection("shaghaf", "SHAGHAF"), collection("harmony", " ")], true),
    ],
  },
  collection("trending", "TRENDING"),
];

describe("scentFamilyName", () => {
  it("gives the menu's name for a collection under the ticked heading, whatever the heading says", () => {
    expect(scentFamilyName(menu, "shaghaf")).toBe("SHAGHAF");
  });

  it("knows a collection whose link was typed as an address", () => {
    const typed: NavItem = { id: "l", label: "LOVE", slug: null, type: "URL", href: "/collections/love" };
    expect(scentFamilyName([heading("COLLECTIONS", [typed], true)], "love")).toBe("LOVE");
    expect(scentFamilyName([heading("COLLECTIONS", [typed], true)], "lov")).toBeNull();
  });

  it("knows no family for collections elsewhere in the menu, a nameless one, or none at all", () => {
    for (const slug of ["men", "trending", "perfumes", "harmony", "perfume-oil", null]) {
      expect(scentFamilyName(menu, slug)).toBeNull();
    }
  });
});
