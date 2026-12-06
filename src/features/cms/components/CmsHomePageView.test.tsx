import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PublishedHomeState } from "../hooks/usePublishedHome";
import { CmsHomePageView } from "./CmsHomePageView";

const home = vi.hoisted(() => ({ state: { status: "loading" } as PublishedHomeState }));

vi.mock("../hooks/usePublishedHome", () => ({ usePublishedHome: () => home.state }));
vi.mock("./LegacyHomeFallback", () => ({ LegacyHomeFallback: () => <div data-testid="legacy-home" /> }));
vi.mock("./CmsSectionList", () => ({ CmsSectionList: () => <div data-testid="cms-sections" /> }));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));

describe("CmsHomePageView (UAE-G462)", () => {
  beforeEach(() => {
    home.state = { status: "loading" };
  });

  it("shows a market without a published homepage its empty state, never the old built-in home", () => {
    // The old code showed Swiss Arabian's pre-CMS home here unless a build setting said otherwise.
    home.state = { status: "empty" };
    render(<CmsHomePageView />);
    expect(screen.queryByTestId("legacy-home")).toBeNull();
    expect(screen.getByText("cms.home.empty")).toBeTruthy();
  });

  it("keeps the built-in home only while the content service cannot be reached", () => {
    home.state = { status: "error" };
    render(<CmsHomePageView />);
    expect(screen.getByTestId("legacy-home")).toBeTruthy();
  });
});
