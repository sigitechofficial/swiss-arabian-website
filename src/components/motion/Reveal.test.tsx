import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InViewItem, Reveal, Stagger, StaggerItem } from "./Reveal";

/** UAE-G376: server HTML never hides content behind opacity 0 waiting for JavaScript. */
describe("Reveal in server HTML", () => {
  it("renders Reveal content visible", () => {
    const html = renderToString(<Reveal>Find a store</Reveal>);
    expect(html).toContain("Find a store");
    expect(html).not.toMatch(/opacity:\s*0/);
  });

  it("renders fade-only Reveal, InViewItem and Stagger items visible", () => {
    const html = renderToString(
      <>
        <Reveal fade>Hero</Reveal>
        <InViewItem>Card</InViewItem>
        <Stagger>
          <StaggerItem>Item</StaggerItem>
        </Stagger>
        <Stagger mode="mount">
          <StaggerItem>Async item</StaggerItem>
        </Stagger>
      </>,
    );
    expect(html).not.toMatch(/opacity:\s*0/);
    expect(html).not.toMatch(/translateY\(\d/);
  });
});
