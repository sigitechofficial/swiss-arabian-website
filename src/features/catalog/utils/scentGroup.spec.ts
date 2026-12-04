import { describe, expect, it } from "vitest";
import { bottleLabels } from "./scentGroup";

describe("bottleLabels (UAE-G168)", () => {
  it("uses the sizes when they tell the bottles apart", () => {
    expect(
      bottleLabels([
        { title: "Layali", size: "CPO 30 ML" },
        { title: "Layali", size: "CPO 15 ML" },
      ]),
    ).toEqual(["CPO 30 ML", "CPO 15 ML"]);
  });

  it("adds what differs in the names when sizes repeat", () => {
    expect(
      bottleLabels([
        { title: "Jannet El Firdaus (ER8E)", size: "EDP 95 ML" },
        { title: "Jannet El Firdaus (W)", size: "CPO 9 ML" },
        { title: "Jannet El Firdaus (R2B)", size: "CPO 9 ML" },
      ]),
    ).toEqual(["(ER8E) · EDP 95 ML", "(W) · CPO 9 ML", "(R2B) · CPO 9 ML"]);
  });

  it("no chooser when the bottles cannot be told apart", () => {
    expect(
      bottleLabels([
        { title: "Oud", size: "9 ML" },
        { title: "Oud", size: "9 ML" },
      ]),
    ).toBeNull();
  });
});
