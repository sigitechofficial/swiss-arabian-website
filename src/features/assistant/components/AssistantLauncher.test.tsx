import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ABOVE_BOTTOM_BAR, FLOATING_SPACE } from "@/lib/layout/bottomBar";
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

  it("reserves its room at the end of the page while it shows, and gives it back when it goes (J-UX5)", () => {
    const root = document.documentElement;
    const { unmount } = button();
    expect(root.style.getPropertyValue("--sa-floating-space")).toBe("80px");
    unmount();
    expect(root.style.getPropertyValue("--sa-floating-space")).toBe("");
  });

  it("the reserved room is the button's on top of any bar or card below it, as the button itself sits", () => {
    expect(FLOATING_SPACE).toBe(ABOVE_BOTTOM_BAR("var(--sa-floating-space, 0px)"));
    expect(FLOATING_SPACE).toContain("var(--sa-bottom-card, 0px)");
  });

  it("both brands' footers keep that room at the page's end, not a card of its own (J-UX5)", () => {
    for (const file of ["src/components/layout/SiteFooter.tsx", "src/brands/sapil/components/shell/SapilFooter.tsx"]) {
      expect(readFileSync(join(process.cwd(), file), "utf8")).toMatch(/<FloatingButtonSpace \/>\s*<\/footer>/);
    }
  });

  it("the page's stylesheet hides it while an overlay is open", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toMatch(/html\[data-overlay-open\]\s+\[data-assistant-launcher\]\s*\{\s*display:\s*none;/);
  });
});
