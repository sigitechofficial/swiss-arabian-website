import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AssistantLauncherButton } from "./AssistantLauncher";

const button = (props: Partial<Parameters<typeof AssistantLauncherButton>[0]> = {}) =>
  render(
    <AssistantLauncherButton
      open={false}
      label="Ask our AI Advisor"
      ariaLabel="Open the shopping assistant"
      onClick={() => {}}
      {...props}
    />,
  );

describe("chat launcher (UAE-G715)", () => {
  it("is a round button by default: the label is hidden until hover or focus, the name stays", () => {
    button();
    const launcher = screen.getByRole("button", { name: "Open the shopping assistant" });
    expect(launcher).toHaveAttribute("data-variant", "icon");
    expect(screen.getByText("Ask our AI Advisor")).toHaveClass("max-w-0", "opacity-0");
  });

  it("shows its label while the chat is open, and always as a pill", () => {
    const { unmount } = button({ open: true, label: "Close" });
    expect(screen.getByRole("button")).toHaveAttribute("data-variant", "pill");
    unmount();
    button({ variant: "pill" });
    expect(screen.getByText("Ask our AI Advisor")).not.toHaveClass("max-w-0");
  });

  it("the page's stylesheet hides it while an overlay is open", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toMatch(/html\[data-overlay-open\]\s+\[data-assistant-launcher\]\s*\{\s*display:\s*none;/);
  });
});
