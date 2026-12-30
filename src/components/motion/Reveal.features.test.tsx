import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * 798: content never waits, hidden, for the animation features. They load after the page and may
 * come late or not at all; the account pages stayed blank when they came after the content.
 */
type Report = (visible: boolean) => void;
let reports: Report[] = [];
let arrive: () => void = () => {};

/** Every observed block is reported in view, or not, when the test says so. */
class Observer {
  constructor(private readonly callback: IntersectionObserverCallback) {}
  observe(target: Element) {
    reports.push((visible) =>
      this.callback(
        [{ target, isIntersecting: visible, intersectionRatio: visible ? 1 : 0 } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      ),
    );
  }
  unobserve() {}
  disconnect() {}
}

async function setup() {
  vi.resetModules();
  const gate = new Promise<void>((resolve) => (arrive = resolve));
  vi.doMock("@/lib/motion/features", async () => {
    await gate;
    const { domAnimation } = await vi.importActual<typeof import("framer-motion")>("framer-motion");
    return { default: domAnimation };
  });
  const { LazyMotion } = await import("framer-motion");
  const { loadMotionFeatures } = await import("@/lib/motion/motionReady");
  const parts = await import("./Reveal");
  const Page = ({ children }: { children?: ReactNode }) => (
    <LazyMotion features={loadMotionFeatures} strict>
      {children}
    </LazyMotion>
  );
  return { ...parts, Page };
}

const inView = (visible: boolean) => act(async () => reports.forEach((report) => report(visible)));
const featuresArrive = () =>
  act(async () => {
    arrive();
    await new Promise((resolve) => setTimeout(resolve, 60));
  });

/** What a shopper sees: the opacity through every parent. */
function opacityOf(text: string): number {
  let value = 1;
  for (let node: HTMLElement | null = screen.getByText(text); node; node = node.parentElement) {
    value *= node.style.opacity === "" ? 1 : Number(node.style.opacity);
  }
  return value;
}

beforeEach(() => {
  reports = [];
  vi.stubGlobal("IntersectionObserver", Observer);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.doUnmock("@/lib/motion/features");
});

type Parts = Awaited<ReturnType<typeof setup>>;
const blocks: Array<[string, (parts: Parts) => ReactNode]> = [
  ["Reveal", ({ Reveal }) => <Reveal>Content</Reveal>],
  ["Reveal, fade only", ({ Reveal }) => <Reveal fade>Content</Reveal>],
  ["InViewItem", ({ InViewItem }) => <InViewItem>Content</InViewItem>],
  ["Stagger", ({ Stagger, StaggerItem }) => <Stagger><StaggerItem>Content</StaggerItem></Stagger>],
  ["Stagger, as it mounts", ({ Stagger, StaggerItem }) => <Stagger mode="mount"><StaggerItem>Content</StaggerItem></Stagger>],
];

describe.each(blocks)("%s, drawn in the browser", (_name, block) => {
  it("is visible when the features never arrive", async () => {
    const parts = await setup();
    render(<parts.Page>{block(parts)}</parts.Page>);
    expect(opacityOf("Content")).toBe(1);
    await inView(true);
    expect(opacityOf("Content")).toBe(1);
  });

  it("stays visible when the features arrive after it, in view or not", async () => {
    const parts = await setup();
    render(<parts.Page>{block(parts)}</parts.Page>);
    await inView(true);
    await featuresArrive();
    expect(opacityOf("Content")).toBe(1);
  });
});

describe("with the features there before the content", () => {
  it.each(blocks.slice(0, 4))("%s starts hidden and appears when it scrolls in", async (_name, block) => {
    const parts = await setup();
    const { rerender } = render(<parts.Page />);
    await featuresArrive();
    rerender(<parts.Page>{block(parts)}</parts.Page>);
    expect(opacityOf("Content")).toBe(0);
    await inView(true);
    await waitFor(() => expect(opacityOf("Content")).toBe(1), { timeout: 4000 });
  });

  it("a Stagger that plays as it mounts needs no scrolling", async () => {
    const parts = await setup();
    const { rerender } = render(<parts.Page />);
    await featuresArrive();
    rerender(<parts.Page>{blocks[4][1](parts)}</parts.Page>);
    await waitFor(() => expect(opacityOf("Content")).toBe(1), { timeout: 4000 });
  });
});
