import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ bar: null as null | { message: unknown } }));
vi.mock("../lib/onsiteBar", () => ({
  registerAnnouncementSlot: () => () => undefined,
  useOnsiteBar: () =>
    state.bar ? { message: state.bar.message, onDismiss: vi.fn(), onCta: vi.fn() } : null,
}));
vi.mock("./OnsiteMessageView", () => ({
  OnsiteBarView: () => <div data-testid="campaign-bar">Sale ends in 2d 3h</div>,
}));

import { OnsiteAnnouncementSlot } from "./OnsiteAnnouncementSlot";

describe("header announcement slot (owner 2026-12-13)", () => {
  it("without a campaign bar shows the announcement as it is", () => {
    state.bar = null;
    render(
      <OnsiteAnnouncementSlot>
        <p>Orders will be delivered within 3-7 working days</p>
      </OnsiteAnnouncementSlot>,
    );
    expect(screen.getByText(/Orders will be delivered/)).toBeTruthy();
    expect(screen.queryByTestId("campaign-bar")).toBeNull();
  });

  it("with a campaign bar keeps the announcement beside the switchers on phones (Swiss Arabian, 600)", () => {
    state.bar = { message: {} };
    render(
      <OnsiteAnnouncementSlot>
        <p>Orders will be delivered within 3-7 working days</p>
      </OnsiteAnnouncementSlot>,
    );
    expect(screen.getByTestId("campaign-bar")).toBeTruthy();
    const announcement = screen.getByText(/Orders will be delivered/).closest("[data-onsite-slot-announcement]");
    expect(announcement?.className).toContain("min-[601px]:hidden");
  });

  it("uses the brand's own phone width (Sapil, 760)", () => {
    state.bar = { message: {} };
    render(
      <OnsiteAnnouncementSlot phoneMaxWidth={760}>
        <p>Free delivery over AED 100</p>
      </OnsiteAnnouncementSlot>,
    );
    const announcement = screen.getByText(/Free delivery/).closest("[data-onsite-slot-announcement]");
    expect(announcement?.className).toContain("min-[761px]:hidden");
  });
});
