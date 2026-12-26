// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { focusInOverlay, showRow } from "./overlayFocus";

const rect = (top: number, bottom: number) => () => ({ top, bottom }) as DOMRect;

function list(inDialog: boolean) {
  const tag = inDialog ? "dialog" : "div";
  document.body.innerHTML = `<${tag}><div id="box" style="overflow-y:auto"><button id="row">Row</button></div></${tag}>`;
  const box = document.getElementById("box")!;
  const row = document.getElementById("row")!;
  row.scrollIntoView = vi.fn();
  box.getBoundingClientRect = rect(100, 300);
  return { box, row };
}

describe("overlay focus", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("never lets the browser scroll to what it focuses", () => {
    const { row } = list(true);
    const focus = vi.spyOn(row, "focus");
    focusInOverlay(row);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(row);
  });

  it("scrolls only the list's own box in an overlay", () => {
    const { box, row } = list(true);
    row.getBoundingClientRect = rect(340, 380);
    showRow(row);
    expect(box.scrollTop).toBe(80);
    row.getBoundingClientRect = rect(70, 110);
    showRow(row);
    expect(box.scrollTop).toBe(50);
    expect(row.scrollIntoView).not.toHaveBeenCalled();
  });

  it("leaves a row in view where it is, and lets the page show a dropdown's row", () => {
    const inside = list(true);
    inside.row.getBoundingClientRect = rect(150, 190);
    showRow(inside.row);
    expect(inside.box.scrollTop).toBe(0);
    const outside = list(false);
    showRow(outside.row);
    expect(outside.row.scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });
});
