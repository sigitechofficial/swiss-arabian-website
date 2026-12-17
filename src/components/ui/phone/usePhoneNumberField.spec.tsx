import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const market = vi.hoisted(() => ({
  current: { catalogContext: { countryCode: "US" }, regionOptions: [] as Array<{ countryCode?: string }> },
}));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => market.current }));
const start = vi.hoisted(() => ({ country: "US" as string | null }));
vi.mock("@/features/markets/hooks/useDestinationCountries", () => ({
  useDestinationCountries: () => ({ destinations: null, startCountry: start.country }),
}));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en", useShopHasOwnText: () => () => true }));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));

const { usePhoneNumberField } = await import("./usePhoneNumberField");

/** The field as the page uses it: the parent keeps the E.164 value, the box shows `national`. */
function useField(initial = "") {
  const [value, setValue] = useState(initial);
  return { value, field: usePhoneNumberField({ value, onChange: setValue }) };
}

/** Types `text` key by key into the box (each key: what the box shows plus the key). */
function typeKeys(result: { current: ReturnType<typeof useField> }, text: string) {
  for (const key of text) act(() => result.current.field.type(`${result.current.field.national}${key}`));
}

beforeEach(() => {
  market.current = { catalogContext: { countryCode: "US" }, regionOptions: [] };
  start.country = "US";
});

describe("phone field: international numbers (UAE-G908)", () => {
  it("keeps a typed + until the dial code chooses the country", () => {
    const { result } = renderHook(() => useField());
    typeKeys(result, "+");
    expect(result.current.field.national).toBe("+");
    typeKeys(result, "4");
    expect(result.current.field.national).toBe("+4");
    typeKeys(result, "4");
    expect(result.current.field.country).toBe("GB");
    typeKeys(result, "7911123456");
    expect(result.current.value).toBe("+447911123456");
  });

  it("reads a pasted international number, whatever the market's country", () => {
    const { result } = renderHook(() => useField());
    act(() => result.current.field.type("+44 7400 123456"));
    expect(result.current.field.country).toBe("GB");
    expect(result.current.value).toBe("+447400123456");
    // A number of a country that shares the dial code keeps its own country (+44 7911 12… is Guernsey).
    act(() => result.current.field.type("+44 7911 123456"));
    expect(result.current.field.country).toBe("GG");
    expect(result.current.value).toBe("+447911123456");
    act(() => result.current.field.type("00971 50 123 4567"));
    expect(result.current.field.country).toBe("AE");
    expect(result.current.value).toBe("+971501234567");
  });

  it("keeps 00 as the start of an international number", () => {
    const { result } = renderHook(() => useField());
    typeKeys(result, "00");
    expect(result.current.field.national).toBe("00");
    typeKeys(result, "966");
    expect(result.current.field.country).toBe("SA");
  });

  it("clears the box when the + is deleted", () => {
    const { result } = renderHook(() => useField());
    typeKeys(result, "+4");
    act(() => result.current.field.type(""));
    expect(result.current.field.national).toBe("");
    expect(result.current.value).toBe("");
  });
});

describe("phone field: starting country (UAE-G908)", () => {
  it("starts on the market's starting country, and on none when it has none", () => {
    start.country = "GB";
    expect(renderHook(() => useField()).result.current.field.country).toBe("GB");
    start.country = null;
    const { result } = renderHook(() => useField());
    expect(result.current.field.country).toBeNull();
    // With no country, a number typed with its dial code still chooses its own.
    act(() => result.current.field.type("+971501234567"));
    expect(result.current.field.country).toBe("AE");
  });
});
