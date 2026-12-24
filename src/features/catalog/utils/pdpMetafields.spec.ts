import { describe, expect, it } from "vitest";
import {
  buyBoxNoteChips,
  familyChips,
  noteNames,
  notesBlurb,
  notesSectionTitle,
  pickPdpMetafields,
  pyramidFromMetafields,
  pyramidNoteChips,
} from "./pdpMetafields";

describe("pdpMetafields", () => {
  it("builds a pyramid only from filled note keys", () => {
    expect(
      pyramidFromMetafields({
        top_note: "Apple, Grapes",
        middle_note: "Iris",
        base_note: "Musk",
      }),
    ).toEqual([
      { level: "Top", names: "Apple, Grapes" },
      { level: "Heart", names: "Iris" },
      { level: "Base", names: "Musk" },
    ]);
  });

  it("drops a notes text that only lists the pyramid again, keeps one that says more", () => {
    const notes = { top_note: "Saffron, Oud", middle_note: "Rose", base_note: "Vanilla" };
    expect(
      notesBlurb({ ...notes, fragrance_notes: "Top Note: Saffron,  Oud\nMiddle Note: rose\nBase Note: Vanilla" }),
    ).toBeUndefined();
    expect(notesBlurb({ ...notes, fragrance_notes: "Opens bright, then warms up." })).toBe("Opens bright, then warms up.");
    expect(notesBlurb({ fragrance_notes: "A soft musk." })).toBe("A soft musk.");
    expect(notesBlurb(undefined)).toBeUndefined();
  });

  it("splits notes on the Arabic comma too", () => {
    expect(noteNames("برغموت، سوسن")).toEqual(["برغموت", "سوسن"]);
  });

  it("hides the pyramid when notes are empty", () => {
    expect(pyramidFromMetafields({})).toEqual([]);
    expect(pyramidFromMetafields(undefined)).toEqual([]);
  });

  it("ignores unknown / woo keys", () => {
    expect(
      pickPdpMetafields({
        top_note: "Apple",
        "woo/video": "https://example.com",
        filter_by: "x",
      }),
    ).toEqual({ top_note: "Apple" });
  });

  it("drops a yes/no flag saved in the size key (gap 9)", () => {
    expect(pickPdpMetafields({ size: "true", top_note: "Rose" })).toEqual({ top_note: "Rose" });
    expect(pickPdpMetafields({ size: "FALSE" })).toBeUndefined();
    expect(pickPdpMetafields({ size: "50 ML" })).toEqual({ size: "50 ML" });
  });

  it("picks one chip from the top, heart, and base notes", () => {
    expect(
      pyramidNoteChips({
        top_note: "Plum, Apple, Cumin",
        middle_note: "Labdanum, Amber",
        base_note: "Musk, Vanilla",
        fragrance_family_text: "Oriental",
      }),
    ).toEqual(["Plum", "Labdanum", "Musk"]);
  });

  it("skips an empty pyramid layer and a repeated note name", () => {
    expect(
      pyramidNoteChips({
        top_note: "Rose",
        base_note: "Rose, Musk",
      }),
    ).toEqual(["Rose", "Musk"]);
    expect(pyramidNoteChips({})).toEqual([]);
  });

  it("splits family chips and defaults the notes heading", () => {
    expect(familyChips({ fragrance_family_text: "Fruity, Woody" })).toEqual([
      "Fruity",
      "Woody",
    ]);
    expect(notesSectionTitle({}, "المكونات العطرية")).toBe("المكونات العطرية");
    expect(notesSectionTitle(null, "Notes")).toBe("Notes");
    expect(notesSectionTitle({ ingredient_heading: "Accords" }, "Notes")).toBe("Accords");
  });

  it("always shows the page's own notes title on an Arabic page, whatever the product imported", () => {
    const ar = "المكونات العطرية";
    expect(notesSectionTitle({ ingredient_heading: "Notes" }, ar, "ar")).toBe(ar);
    expect(notesSectionTitle({ ingredient_heading: "ملحوظات" }, ar, "ar")).toBe(ar);
    expect(notesSectionTitle({}, ar, "ar")).toBe(ar);
    // A Latin-script language cannot be told apart: the product's heading stands.
    expect(notesSectionTitle({ ingredient_heading: "Notes" }, "Notes olfactives", "fr")).toBe("Notes");
    expect(notesSectionTitle({ ingredient_heading: "Accords" }, "Notes", "en")).toBe("Accords");
  });

  it("takes the buy box chips from the notes, else the family, else none (UAE-G209)", () => {
    expect(buyBoxNoteChips({ top_note: "Lemon", middle_note: "Iris", base_note: "Musk" })).toEqual([
      "Lemon",
      "Iris",
      "Musk",
    ]);
    expect(buyBoxNoteChips({ fragrance_family_text: "Woody, Amber" })).toEqual(["Woody", "Amber"]);
    // No notes and no family: no chips (never the brand or store name).
    expect(buyBoxNoteChips({})).toEqual([]);
    expect(buyBoxNoteChips(null)).toEqual([]);
  });
});
