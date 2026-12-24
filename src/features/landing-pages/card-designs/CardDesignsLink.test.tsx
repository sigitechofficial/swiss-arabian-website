import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CardDesignsLink } from "./CardDesignsLink";

vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));

afterEach(() => {
  cleanup();
  delete window.__SITE_RUNTIME__;
});

describe("CardDesignsLink", () => {
  it.each(["local", "dev"] as const)("shows on %s", (appEnv) => {
    window.__SITE_RUNTIME__ = { appEnv };
    render(<CardDesignsLink />);
    expect(screen.getByRole("link", { name: "Card designs" }).getAttribute("href")).toBe("/card-designs");
  });

  it.each(["staging", "production", undefined] as const)("never shows on %s", (appEnv) => {
    window.__SITE_RUNTIME__ = { appEnv };
    const { container } = render(<CardDesignsLink />);
    expect(container.innerHTML).toBe("");
  });
});
