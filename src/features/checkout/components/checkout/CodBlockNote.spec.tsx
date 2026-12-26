import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CodBlockNote } from "./CodBlockNote";

const block = (...names: (string | null)[]) => ({
  code: "COD_NOT_AVAILABLE_FOR_PRODUCTS",
  products: names.map((name, index) => ({ productId: `p-${index}`, name })),
});

describe("CodBlockNote", () => {
  it.each([
    ["one product", block("Rose 01"), "Cash on delivery isn’t available for Rose 01."],
    ["two", block("Rose 01", "Oud"), "Cash on delivery isn’t available for Rose 01 and Oud."],
    ["more than two", block("Rose 01", "Oud", "Musk", "Amber"), "Cash on delivery isn’t available for Rose 01, Oud and 2 more."],
    ["one of two without a name", block("Rose 01", null), "Cash on delivery isn’t available for some products in your bag."],
    ["a nameless one among more", block("Rose 01", null, "Oud"), "Cash on delivery isn’t available for Rose 01, Oud and 1 more."],
    ["no name known", block(null), "Cash on delivery isn’t available for some products in your bag."],
  ])("%s", (_name, value, text) => {
    render(<CodBlockNote block={value} className="" />);
    expect(screen.getByRole("status").textContent).toBe(text);
  });

  it.each([null, undefined, block()])("says nothing when nothing blocks it", (value) => {
    render(<CodBlockNote block={value} className="" />);
    expect(screen.queryByRole("status")).toBeNull();
  });
});
