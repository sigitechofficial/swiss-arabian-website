import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlacesAddressInput } from "./PlacesAddressInput";
import type { ParsedStreetAddress } from "./parseGooglePlace";

const google = vi.hoisted(() => ({ enabled: true, fetchSuggestions: vi.fn(), tokens: 0 }));

vi.mock("./GooglePlacesProvider", () => ({ useGooglePlacesEnabled: () => google.enabled }));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@vis.gl/react-google-maps", () => {
  const library = {
    AutocompleteSessionToken: class {
      id = (google.tokens += 1);
    },
    AutocompleteSuggestion: {
      fetchAutocompleteSuggestions: (request: unknown) => google.fetchSuggestions(request),
    },
  };
  return { useMapsLibrary: () => library };
});

const part = (type: string, longText: string, shortText = longText) => ({ types: [type], longText, shortText });
const DUBAI = [
  part("street_number", "12"),
  part("route", "Al Wasl Road"),
  part("locality", "Dubai"),
  part("administrative_area_level_1", "Dubai"),
  part("country", "United Arab Emirates", "AE"),
];

function suggestion(placeId: string, text: string, fetchFields = vi.fn(async () => ({ place: { addressComponents: DUBAI } }))) {
  return {
    fetchFields,
    placePrediction: { placeId, text: { text }, mainText: { text: text.split(",")[0] }, toPlace: () => ({ fetchFields }) },
  };
}

function Field({ onResolved, countryCode = "AE" }: { onResolved?: (parsed: ParsedStreetAddress) => void; countryCode?: string }) {
  const [value, setValue] = useState("");
  return (
    <label>
      Street
      <PlacesAddressInput name="delAddr1" value={value} onChange={setValue} countryCode={countryCode} onResolved={onResolved} />
    </label>
  );
}

const field = () => screen.getByLabelText<HTMLInputElement>("Street");
const type = async (text: string) => {
  fireEvent.change(field(), { target: { value: text } });
  await act(() => vi.advanceTimersByTimeAsync(300));
};
const settle = () => act(() => vi.advanceTimersByTimeAsync(0));

describe("PlacesAddressInput (Google Places API, New)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    google.enabled = true;
    google.tokens = 0;
    google.fetchSuggestions.mockReset();
    google.fetchSuggestions.mockResolvedValue({
      suggestions: [suggestion("a", "12 Al Wasl Road, Dubai"), suggestion("b", "Al Wasl Square, Dubai")],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("asks once typing pauses, for addresses of the delivery country, in one billed search", async () => {
    render(<Field />);
    await type("al");
    expect(google.fetchSuggestions).not.toHaveBeenCalled();

    fireEvent.change(field(), { target: { value: "al w" } });
    await type("al wasl");
    await type("al wasl r");
    expect(google.fetchSuggestions).toHaveBeenCalledTimes(2);
    const [first, second] = google.fetchSuggestions.mock.calls.map(([request]) => request);
    expect(first).toMatchObject({ input: "al wasl", includedRegionCodes: ["ae"] });
    expect(second.sessionToken).toBe(first.sessionToken);
    expect(screen.getAllByRole("option")).toHaveLength(2);
    expect(screen.getByText("Google Maps")).toHaveAttribute("translate", "no");
  });

  it("fills the address from a clicked suggestion, and the next search is a new one", async () => {
    const onResolved = vi.fn();
    render(<Field onResolved={onResolved} />);
    await type("al wasl");
    fireEvent.click(screen.getByText("12 Al Wasl Road, Dubai"));
    await settle();

    expect(field().value).toBe("12 Al Wasl Road");
    expect(onResolved).toHaveBeenCalledExactlyOnceWith({
      address1: "12 Al Wasl Road",
      address2: "",
      city: "Dubai",
      province: "Dubai",
      countryCode: "AE",
      postalCode: "",
    });
    expect(screen.queryByRole("listbox")).toBeNull();

    await type("jumeirah");
    const tokens = google.fetchSuggestions.mock.calls.map(([request]) => request.sessionToken.id);
    expect(tokens).toEqual([1, 2]);
  });

  it("works from the keyboard, and Enter without a choice still sends the form", async () => {
    render(<Field />);
    await type("al wasl");
    expect(fireEvent.keyDown(field(), { key: "Enter" })).toBe(true);

    fireEvent.keyDown(field(), { key: "ArrowDown" });
    expect(field()).toHaveAttribute("aria-activedescendant", screen.getAllByRole("option")[0]!.id);
    fireEvent.keyDown(field(), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();

    await type("al wasl r");
    fireEvent.keyDown(field(), { key: "ArrowUp" });
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    expect(fireEvent.keyDown(field(), { key: "Enter" })).toBe(false);
    await settle();
    expect(field().value).toBe("12 Al Wasl Road");
  });

  it("shows no late answer: not an older one, and none after the shopper left the field", async () => {
    let answerFirst: (value: unknown) => void = () => {};
    google.fetchSuggestions.mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)));
    render(<Field />);
    await type("old");
    await type("al wasl");
    await act(async () => answerFirst({ suggestions: [suggestion("z", "Old Street")] }));
    expect(screen.queryByText("Old Street")).toBeNull();
    expect(screen.getAllByRole("option")).toHaveLength(2);

    fireEvent.change(field(), { target: { value: "al wasl ro" } });
    fireEvent.blur(field());
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("fills a chosen address after the shopper moved on, but never over new typing", async () => {
    let read: (value: unknown) => void = () => {};
    const slow = () => suggestion("a", "12 Al Wasl Road, Dubai", vi.fn(() => new Promise((resolve) => (read = resolve))) as never);
    google.fetchSuggestions.mockResolvedValue({ suggestions: [slow()] });
    render(<Field />);
    await type("al wasl");
    fireEvent.click(screen.getByRole("option"));
    fireEvent.blur(field());
    await act(async () => read({ place: { addressComponents: DUBAI } }));
    expect(field().value).toBe("12 Al Wasl Road");

    await type("al wasl");
    fireEvent.click(screen.getByRole("option"));
    fireEvent.change(field(), { target: { value: "My own street" } });
    await act(async () => read({ place: { addressComponents: DUBAI } }));
    expect(field().value).toBe("My own street");
  });

  it("stays an ordinary field when Google does not answer", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    google.fetchSuggestions.mockRejectedValueOnce(new Error("Places API (New) has not been used in project"));
    const onResolved = vi.fn();
    render(<Field onResolved={onResolved} />);
    await type("al wasl");
    expect(field().value).toBe("al wasl");
    expect(screen.queryByRole("listbox")).toBeNull();

    // The place itself cannot be read: its name is still the street line.
    google.fetchSuggestions.mockResolvedValueOnce({
      suggestions: [suggestion("a", "Al Wasl Square, Dubai", vi.fn(async () => Promise.reject(new Error("down"))) as never)],
    });
    await type("al wasl s");
    fireEvent.click(screen.getByRole("option"));
    await settle();
    expect(field().value).toBe("Al Wasl Square");
    expect(onResolved).toHaveBeenCalledWith(expect.objectContaining({ address1: "Al Wasl Square", city: "" }));
  });

  it("without a Maps key it is a plain field the browser can fill", () => {
    google.enabled = false;
    render(<Field />);
    expect(field()).toHaveAttribute("autocomplete", "address-line1");
    expect(field()).not.toHaveAttribute("role");
  });
});
