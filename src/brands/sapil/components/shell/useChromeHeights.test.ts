import { describe, expect, it } from "vitest";
import { rowsAbove } from "./useChromeHeights";

describe("rowsAbove", () => {
  it("counts the rows inside a display: contents wrapper, not the wrapper (it measures 0)", () => {
    document.body.innerHTML = `
      <div id="page">
        <div id="chrome" style="display: contents"><div id="bar"></div><header id="header"></header></div>
        <main id="main"></main>
      </div>`;
    const ids = rowsAbove(document.getElementById("main")!).map((el) => el.id);
    expect(ids.sort()).toEqual(["bar", "header"]);
  });

  it("counts plain earlier siblings as rows", () => {
    document.body.innerHTML = `<div><div id="a"></div><div id="b"></div><main id="main"></main></div>`;
    expect(rowsAbove(document.getElementById("main")!).map((el) => el.id).sort()).toEqual(["a", "b"]);
  });
});
