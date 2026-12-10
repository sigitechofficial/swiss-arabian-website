import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CmsTextBlock } from "./CmsTextBlock";

/** UAE-G212: "Left" / "Right" are the start and the end of the line (right to left on Arabic pages). */
describe("CmsTextBlock alignment", () => {
  it("uses the start and the end of the line, never a fixed side", () => {
    expect(renderToStaticMarkup(<CmsTextBlock data={{ body: "x", alignment: "left" }} />)).toContain("text-start");
    expect(renderToStaticMarkup(<CmsTextBlock data={{ body: "x", alignment: "right" }} />)).toContain("text-end");
    expect(renderToStaticMarkup(<CmsTextBlock data={{ body: "x" }} />)).toContain("text-start");
    expect(renderToStaticMarkup(<CmsTextBlock data={{ body: "x", alignment: "center" }} />)).toContain("text-center");
    const html = renderToStaticMarkup(<CmsTextBlock data={{ body: "x", alignment: "right" }} />);
    expect(html).not.toContain("text-right");
  });
});
