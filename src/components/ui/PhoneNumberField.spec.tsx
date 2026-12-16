import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

// The selected market's country (admin: Markets → country); UAE unless a test says otherwise.
let marketCountry = "AE";
vi.mock("@/providers/MarketProvider", () => ({
  useMarket: () => ({ marketId: "M", catalogContext: { countryCode: marketCountry }, regionOptions: [] }),
}));
// One-country markets here (no delivery country list): the field starts on the market's country.
vi.mock("@/features/markets/hooks/useStorefrontMarkets", () => ({ useStorefrontMarkets: () => ({ data: undefined }) }));

import { PhoneNumberField } from "./PhoneNumberField";

/** The field as a form uses it: the form keeps the E.164 value. */
function Harness({ onValue }: { onValue: (value: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <PhoneNumberField
      id="mobile"
      value={value}
      onChange={(next) => {
        setValue(next);
        onValue(next);
      }}
    />
  );
}

/** The country picker's label ("Country: Kuwait (+965)"), whatever control draws it. */
function pickerLabel(): string {
  return document.querySelector('[aria-label*="+"]')?.getAttribute("aria-label") ?? "";
}

function enter(text: string) {
  const values: string[] = [];
  render(<Harness onValue={(value) => values.push(value)} />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
  return values.at(-1);
}

describe("PhoneNumberField starts on the market's country", () => {
  afterEach(() => {
    marketCountry = "AE";
  });

  it.each([
    ["AE", "+971"],
    ["KW", "+965"],
    ["QA", "+974"],
  ])("%s market → %s", (country, dial) => {
    marketCountry = country;
    render(<Harness onValue={() => undefined} />);
    expect(pickerLabel()).toContain(dial);
  });

  it("a number typed in a Kuwait market is a Kuwaiti number", () => {
    marketCountry = "KW";
    expect(enter("5123 4567")).toBe("+96551234567");
  });
});

describe("PhoneNumberField reads a number however it is typed or pasted", () => {
  it.each([
    ["50 123 4567", "+971501234567"],
    ["0501234567", "+971501234567"],
    ["971501234567", "+971501234567"],
    ["+971 50 123 4567", "+971501234567"],
    ["00971 50 123 4567", "+971501234567"],
    ["+971-50-123-4567", "+971501234567"],
  ])("%s → %s", (typed, expected) => {
    expect(enter(typed)).toBe(expected);
  });

  it("a number pasted with another country's code switches the country", () => {
    expect(enter("+966 51 234 5678")).toBe("+966512345678");
    expect(pickerLabel()).toContain("+966");
  });

  it("the browser's autofill of a full international number is not cut short", () => {
    // 16 characters: the box used to stop at 12 and keep "+97150123456".
    expect(enter("+971 50 123 4567")).toBe("+971501234567");
  });
});

describe("PhoneNumberField says what is wrong with a number (checkout shows it under the field)", () => {
  it.each([
    ["AE", "8476356", /valid United Arab Emirates phone number\. Example: .*50 123 4567/],
    ["KW", "123", /valid Kuwait phone number\. Example: /],
  ])("%s: %s", (country, typed, message) => {
    marketCountry = country;
    enter(typed);
    expect((screen.getByRole("textbox") as HTMLInputElement).validationMessage).toMatch(message);
    marketCountry = "AE";
  });

  it("a number begun with + and left unfinished is not accepted; a full one is", () => {
    enter("+");
    const box = screen.getByRole("textbox") as HTMLInputElement;
    expect(box.validity.valid).toBe(false);
    fireEvent.change(box, { target: { value: "+971 50 123 4567" } });
    expect(box.validity.valid).toBe(true);
  });
});
