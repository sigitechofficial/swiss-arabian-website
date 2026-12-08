import { describe, expect, it } from "vitest";
import { SAPIL_PASTELS } from "../../ui";
import { postCoverPastel } from "./BlogPostCard";

describe("postCoverPastel (a post without a picture)", () => {
  it("is always one of the nine v9 pastels", () => {
    for (const slug of ["qa-rich-text-post", "a", "", "عطر-الشتاء", "notes-on-oud-2026"]) {
      expect(SAPIL_PASTELS).toContain(postCoverPastel(slug));
    }
  });

  it("gives the same post the same colour every time", () => {
    expect(postCoverPastel("qa-rich-text-post")).toBe(postCoverPastel("qa-rich-text-post"));
  });

  it("spreads posts over the palette", () => {
    const colours = new Set(Array.from({ length: 40 }, (_, i) => postCoverPastel(`post-${i}`)));
    expect(colours.size).toBeGreaterThan(4);
  });
});
