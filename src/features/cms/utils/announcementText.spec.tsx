import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnnouncementText, announcementParts, announcementPlainText } from "./announcementText";

describe("announcement text as the CMS formats it (UAE-G1304, both brands)", () => {
  it("bolds **words**", () => {
    const { container } = render(<p><AnnouncementText message="New: **The Scent Society** · now" /></p>);
    expect(container.querySelector("p")?.innerHTML).toBe("New: <b>The Scent Society</b> · now");
  });

  it("reads several bold runs and Arabic text", () => {
    expect(announcementParts("**جديد**: مجموعة **The Scent Society**")).toEqual([
      { text: "جديد", strong: true },
      { text: ": مجموعة ", strong: false },
      { text: "The Scent Society", strong: true },
    ]);
  });

  it("gives the words without markers for tooltips and names", () => {
    expect(announcementPlainText("NEW: **THE SCENT SOCIETY**")).toBe("NEW: THE SCENT SOCIETY");
  });

  it("leaves a lone or unclosed marker as typed, and plain text unchanged", () => {
    expect(announcementPlainText("2 ** 3 offers")).toBe("2 ** 3 offers");
    expect(announcementPlainText("Free delivery over AED 150")).toBe("Free delivery over AED 150");
  });
});
