import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SubscriptionDesignsLink } from "./SubscriptionDesignsLink";

afterEach(() => {
  cleanup();
  delete window.__SITE_RUNTIME__;
});

describe("SubscriptionDesignsLink", () => {
  it.each(["local", "dev"] as const)("shows on %s", (appEnv) => {
    window.__SITE_RUNTIME__ = { appEnv };
    render(<SubscriptionDesignsLink />);
    expect(screen.getByRole("link", { name: "Subscription designs" }).getAttribute("href")).toBe(
      "/api/subscription-designs/all.html",
    );
  });

  it.each(["staging", "production", undefined] as const)("never shows on %s", (appEnv) => {
    window.__SITE_RUNTIME__ = { appEnv };
    const { container } = render(<SubscriptionDesignsLink />);
    expect(container.innerHTML).toBe("");
  });
});
