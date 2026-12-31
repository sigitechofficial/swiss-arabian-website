import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SavedAddressPicker } from "./SavedAddressPicker";

const locale = vi.hoisted(() => ({ code: "en" }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => locale.code }));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/components/ui/select/Select", () => ({
  Select: ({ options }: { options: { value: string; label: string }[] }) => (
    <ul>{options.map((o) => <li key={o.value}>{o.label}</li>)}</ul>
  ),
}));
afterEach(cleanup);

const labels = (codes: string[]) => {
  render(
    <SavedAddressPicker
      choices={codes.map((countryCode, i) => ({ id: `a${i}`, fullName: "Sara", address1: `Street ${i}`, city: "Town", countryCode }))}
      value={null}
      onChoose={() => {}}
    />,
  );
  return screen.getAllByRole("listitem").map((li) => li.textContent);
};

describe("the saved-address chooser (point 780)", () => {
  it.each(["en", "ar", "fr"])("names the country in %s where the addresses are in several", (code) => {
    locale.code = code;
    const name = new Intl.DisplayNames([code], { type: "region" });
    const [first, second] = labels(["DE", "GB"]);
    expect(first).toContain(name.of("DE"));
    expect(second).toContain(name.of("GB"));
  });

  it("does not repeat the one country", () => {
    locale.code = "en";
    expect(labels(["AE", "AE"])[0]).toBe("Sara, Street 0, Town");
  });
});
