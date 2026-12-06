import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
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

describe("Reveal mounted after hydration", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("still starts hidden and waits to scroll in (client navigation, async lists)", async () => {
    const { render, screen } = await import("@testing-library/react");
    // jsdom has no IntersectionObserver: one that never reports the block in view.
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    render(<Reveal>Later section</Reveal>);
    expect(screen.getByText("Later section").style.opacity).toBe("0");
  });
});
