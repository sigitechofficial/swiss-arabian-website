import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { loadSapilMessages } from "../../i18n/load";
import { SapilCopyProvider } from "../../i18n/SapilCopy";
import { PdpDescription } from "./PdpDescription";

describe("Sapil product description, folded below Add to bag (owner 2027-01-01)", () => {
  it("shows only its heading until the arrow opens it, and stays in the page", async () => {
    const messages = await loadSapilMessages("en");
    const { container } = render(
      <SapilCopyProvider messages={messages}>
        <PdpDescription text="A tropical swirl of pineapple, coconut milk and vanilla." />
      </SapilCopyProvider>,
    );
    const toggle = screen.getByRole("button", { name: "Description" });
    const text = container.querySelector("p");
    // Folded: not a line shows, but the text is in the HTML for search engines.
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(text?.hidden).toBe(true);
    expect(text?.textContent).toContain("A tropical swirl");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(text?.hidden).toBe(false);
    fireEvent.click(toggle);
    expect(text?.hidden).toBe(true);
  });
});
