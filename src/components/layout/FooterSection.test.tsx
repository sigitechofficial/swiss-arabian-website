// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vitest";
import { FooterSection } from "./FooterSection";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => document.body.replaceChildren());

it("starts closed on phones, opens on a tap, and always holds its links", () => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  act(() => root.render(<FooterSection heading="Shop"><a href="https://example.com/men">Men</a></FooterSection>));
  const button = host.querySelector("button")!;
  const body = document.getElementById(button.getAttribute("aria-controls")!)!;
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(body.className).toContain("max-[767px]:invisible");
  expect(body.querySelector("a")?.getAttribute("href")).toBe("https://example.com/men");
  act(() => button.click());
  expect(button.getAttribute("aria-expanded")).toBe("true");
  expect(body.className).not.toContain("max-[767px]:invisible");
  act(() => root.unmount());
});
