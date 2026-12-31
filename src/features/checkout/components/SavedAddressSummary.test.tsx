import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SavedAddressSummary } from "./SavedAddressSummary";

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
afterEach(cleanup);

/** On an Arabic page a line that starts with its house number showed the number at the wrong end (point 782). */
it("each line of the chosen address stands in its own direction", () => {
  const address = {
    fullName: "Emma London",
    company: "Garden Ltd.",
    address1: "7 Garden Lane",
    address2: "Flat 3",
    city: "London",
    emirate: "",
    postalCode: "SW1A 1AA",
    phone: "+447400123456",
  };
  const { container } = render(<SavedAddressSummary address={address as never} countryCode="GB" />);
  const lines = [...container.querySelectorAll("p")];
  expect(lines.map((line) => line.textContent)).toEqual([
    "Emma London",
    "Garden Ltd.",
    "7 Garden Lane, Flat 3",
    "London, SW1A 1AA",
    "+447400123456",
  ]);
  for (const line of lines) expect(line.firstElementChild?.tagName).toBe("BDI");
  expect(lines.at(-1)!.firstElementChild!.getAttribute("dir")).toBe("ltr");
});
