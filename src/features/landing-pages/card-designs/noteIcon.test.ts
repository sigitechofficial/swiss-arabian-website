import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { notePhoto } from "./noteIcon";

describe("notePhoto", () => {
  it.each([
    ["Cambodian Oud", "oud"],
    ["Agarwood", "oud"],
    ["Turkish Rose Absolute", "rose"],
    ["Cinnamon Bark", "cinnamon"],
    ["Cedar wood", "cedarwood"],
    ["Sandalwood", "sandalwood"],
    ["Dry Amber", "amber"],
    ["Vanilla Bourbon Absolute", "vanilla"],
    [" Pepper ", "black-pepper"],
  ])("%s has a photo that exists", (note, file) => {
    const photo = notePhoto(note);
    expect(photo).toBe(`/assets/notes/ingredients/${file}.webp`);
    expect(existsSync(join(process.cwd(), "public", photo!))).toBe(true);
  });

  it.each(["Pink Pepper", "White Rose", "Ambergris", "Amberwood", "Frankincense", "Jasmine", "Pink"])(
    "%s has none: no photo shows it",
    (note) => expect(notePhoto(note)).toBeNull(),
  );
});
