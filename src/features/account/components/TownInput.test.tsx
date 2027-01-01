import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toRegionSet, type TownChoice } from "../utils/addressRegions";
import { TownInput } from "./TownInput";

const google = vi.hoisted(() => ({ enabled: true, locale: "en", fetchSuggestions: vi.fn() }));

vi.mock("@/lib/google/GooglePlacesProvider", () => ({ useGooglePlacesEnabled: () => google.enabled }));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => google.locale }));
vi.mock("@vis.gl/react-google-maps", () => {
  const library = {
    AutocompleteSessionToken: class {},
    AutocompleteSuggestion: {
      fetchAutocompleteSuggestions: (request: unknown) => google.fetchSuggestions(request),
    },
  };
  return { useMapsLibrary: () => library };
});

const saudi = toRegionSet({
  countryCode: "SA",
  kind: "REGION",
  regions: [
    { name: "Riyadh", areas: ["Riyadh", "Al Kharj"] },
    { name: "Asir", aliases: ["aseer province"], areas: ["Abha"] },
    { name: "Najran", areas: ["Najran", "Sharurah"] },
  ],
  format: { fields: [{ key: "city", required: true }] },
});

/** What Google answers: the suggestion's own name, then the town and region of its address. */
const town = (name: string, city: string | null, province: string) => ({
  placePrediction: {
    placeId: name,
    text: { text: `${name} Saudi Arabia` },
    mainText: { text: name },
    toPlace: () => ({
      fetchFields: async () => ({
        place: {
          addressComponents: [
            ...(city ? [{ types: ["locality", "political"], longText: city, shortText: city }] : []),
            ...(province ? [{ types: ["administrative_area_level_1"], longText: province, shortText: province }] : []),
          ],
        },
      }),
    }),
  },
});
const answers = (...suggestions: ReturnType<typeof town>[]) => google.fetchSuggestions.mockResolvedValue({ suggestions });

function Form({ onTown, country = "SA" }: { onTown?: (town: TownChoice) => void; country?: string }) {
  const [form, setForm] = useState<{ city: string; region?: string }>({ city: "", region: "Riyadh" });
  return (
    <>
      <TownInput
        aria-label="City"
        regionSet={saudi}
        region={form.region}
        countryCode={country}
        value={form.city}
        onChange={(event) => setForm((prev) => ({ ...prev, city: event.target.value }))}
        onTown={(chosen) => {
          onTown?.(chosen);
          setForm((prev) => ({ city: chosen.city, region: chosen.region ?? prev.region }));
        }}
      />
      <output>{form.region}</output>
    </>
  );
}

const field = () => screen.getByLabelText<HTMLInputElement>("City");
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const type = async (text: string) => {
  fireEvent.change(field(), { target: { value: text } });
  await act(() => vi.advanceTimersByTimeAsync(300));
};
const choose = async (text: string) => {
  fireEvent.click(screen.getByText(text));
  await act(() => vi.advanceTimersByTimeAsync(0));
};

describe("the City field with Google's towns", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    google.enabled = true;
    google.locale = "en";
    google.fetchSuggestions.mockReset();
    answers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows the region's own cities on a click, without asking Google", () => {
    render(<Form />);
    fireEvent.click(field());
    expect(options()).toEqual(["RiyadhRiyadh", "Al KharjRiyadh"]);
    expect(screen.queryByText("Google Maps")).toBeNull();
    expect(google.fetchSuggestions).not.toHaveBeenCalled();
  });

  it("finds one of our cities in any region, and sets its region", async () => {
    render(<Form />);
    await type("sharu");
    await choose("Sharurah");
    expect(field()).toHaveValue("Sharurah");
    expect(screen.getByRole("status")).toHaveTextContent("Najran");
    expect(options()).toEqual([]);
  });

  it("adds Google's towns under ours, asked for in English, and credits Google", async () => {
    answers(town("Sharurah", "Sharorah", "Najran Province"), town("Shara", "Shara", "Aseer Province"));
    render(<Form />);
    await type("shar");
    // Google's Sharurah is ours already: once in the list.
    expect(options()).toEqual(["SharurahNajran", "Shara"]);
    expect(screen.getByText("Google Maps")).toHaveAttribute("translate", "no");
    expect(google.fetchSuggestions.mock.calls[0][0]).toMatchObject({ includedRegionCodes: ["sa"], language: "en" });
  });

  it("a town only Google knows fills the city and its region, by the region's other spelling too", async () => {
    answers(town("Tathleeth", "Tathleeth", "Aseer Province"));
    render(<Form />);
    await type("tathl");
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    fireEvent.keyDown(field(), { key: "Enter" });
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(field()).toHaveValue("Tathleeth");
    expect(screen.getByRole("status")).toHaveTextContent("Asir");
  });

  it("keeps our spelling of a town Google writes differently, and English for an Arabic name", async () => {
    const onTown = vi.fn();
    answers(town("Al-Kharj", "Al-Kharj", "Riyadh Province"), town("حبونا", "Hubuna", "Najran Province"), town("شرورة", "Sharorah", "Najran Province"));
    render(<Form onTown={onTown} />);
    for (const name of ["Al-Kharj", "حبونا", "شرورة"]) {
      await type("xyz");
      await choose(name);
    }
    expect(onTown.mock.calls.map(([chosen]) => chosen)).toEqual([
      { city: "Al Kharj", region: "Riyadh" },
      { city: "Hubuna", region: "Najran" },
      { city: "Sharurah", region: "Najran" },
    ]);
  });

  it("leaves out the word for the district around a town, and shows the town once", async () => {
    const onTown = vi.fn();
    answers(
      town("Riyadh Principality", "Riyadh", "Riyadh Province"),
      town("Balqarn Principality", null, "Aseer Province"),
      town("Balqarn", "Balqarn", "Aseer Province"),
    );
    render(<Form onTown={onTown} />);
    await type("riyadh");
    expect(options()).toEqual(["RiyadhRiyadh", "Balqarn"]);
    await choose("Balqarn");
    expect(onTown).toHaveBeenCalledWith({ city: "Balqarn", region: "Asir" });
  });

  it("empties a region our list does not know, and leaves it alone when Google does not say", async () => {
    answers(town("Newtown", "Newtown", "Somewhere Province"), town("Oldtown", null, ""));
    render(<Form />);
    await type("town");
    await choose("Oldtown");
    expect(screen.getByRole("status")).toHaveTextContent("Riyadh");
    await type("town");
    await choose("Newtown");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("any other town can be typed, also when Google does not answer", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    google.fetchSuggestions.mockRejectedValue(new Error("offline"));
    render(<Form />);
    await type("My Village");
    expect(field()).toHaveValue("My Village");
    expect(screen.getByRole("status")).toHaveTextContent("Riyadh");
    await type("khar");
    expect(options()).toEqual(["Al KharjRiyadh"]);
  });

  it("finds and shows our cities in Arabic on an Arabic page, and stores the English name", async () => {
    google.locale = "ar";
    render(<Form />);
    await type("شرو");
    await choose("شرورة");
    expect(field()).toHaveValue("Sharurah");
  });

  it("without Google, or in another country, it is the field with our own list", () => {
    google.enabled = false;
    const { unmount } = render(<Form />);
    expect([...(field().list?.options ?? [])].map((option) => option.value)).toEqual(["Riyadh", "Al Kharj"]);
    unmount();
    google.enabled = true;
    render(<Form country="QA" />);
    expect(field().list).not.toBeNull();
  });
});
