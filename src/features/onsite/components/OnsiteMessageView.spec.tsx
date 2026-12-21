import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OnsiteMessageView } from "./OnsiteMessageView";
import type { OnsiteMessage } from "../types";

const popup: OnsiteMessage = {
  ruleId: "rule-1",
  slot: "POPUP",
  title: "Welcome",
  body: "Take a look around",
  ctaLabel: "Shop now",
  ctaUrl: "/products",
};

describe("OnsiteMessageView popup", () => {
  it("shows the message as a labelled dialog with its call to action", () => {
    render(<OnsiteMessageView message={popup} onDismiss={vi.fn()} onCta={vi.fn()} />);
    const dialog = screen.getByRole("dialog", { name: "Welcome" });
    expect(dialog).toHaveTextContent("Take a look around");
    expect(screen.getByRole("link", { name: "Shop now" })).toHaveAttribute("href", "/products");
  });

  it("covers the whole page, including the fixed site header (z-200)", () => {
    const { container } = render(<OnsiteMessageView message={popup} onDismiss={vi.fn()} onCta={vi.fn()} />);
    expect((container.firstElementChild as HTMLElement).className).toContain("z-[220]");
  });

  // Into the dialog itself, not onto the cross, which then opened with a ring round it (owner 2026-12-17).
  it("moves focus into the popup", () => {
    render(<OnsiteMessageView message={popup} onDismiss={vi.fn()} onCta={vi.fn()} />);
    expect(screen.getByRole("dialog")).toHaveFocus();
  });

  it("dismisses with the close button, Escape and a click outside", async () => {
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<OnsiteMessageView message={popup} onDismiss={onDismiss} onCta={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Close" }));
    await user.keyboard("{Escape}");
    // The backdrop inside the modal <dialog> (UAE-G373).
    await user.click(container.querySelector("dialog")?.firstElementChild as HTMLElement);
    expect(onDismiss).toHaveBeenCalledTimes(3);
  });

  it("does not dismiss when the dialog itself is clicked", async () => {
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    render(<OnsiteMessageView message={popup} onDismiss={onDismiss} onCta={vi.fn()} />);
    await user.click(screen.getByRole("dialog"));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("reports a click on the call to action", async () => {
    const onCta = vi.fn((event?: unknown) => event);
    const user = userEvent.setup();
    render(<OnsiteMessageView message={popup} onDismiss={vi.fn()} onCta={onCta} />);
    await user.click(screen.getByRole("link", { name: "Shop now" }));
    expect(onCta).toHaveBeenCalledTimes(1);
  });

  it("leaves out the call to action when there is no label and link", () => {
    render(
      <OnsiteMessageView message={{ ...popup, ctaLabel: undefined, ctaUrl: undefined }} onDismiss={vi.fn()} onCta={vi.fn()} />,
    );
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("OnsiteMessageView banner", () => {
  const banner: OnsiteMessage = { ...popup, slot: "BANNER" };

  it("renders a labelled bar, not a modal dialog", () => {
    render(<OnsiteMessageView message={banner} onDismiss={vi.fn()} onCta={vi.fn()} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("region", { name: "Welcome" })).toHaveTextContent("Take a look around");
  });

  it("sits above the fixed site header (z-200) and at the bottom, so it never hides the menu", () => {
    render(<OnsiteMessageView message={banner} onDismiss={vi.fn()} onCta={vi.fn()} />);
    const bar = screen.getByRole("region", { name: "Welcome" });
    expect(bar.className).toContain("z-[210]");
    expect(bar.className).not.toContain("top-0");
    // On top of any bar the page pins to the bottom (QA-108), never over it.
    expect(bar.style.bottom).toBe("var(--sa-bottom-bar, 0px)");
  });

  it("reports its height so the floating buttons clear it, and clears it when it goes (QA-108)", async () => {
    const { ABOVE_BOTTOM_BAR } = await import("@/lib/layout/bottomBar");
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ height: 48 } as DOMRect);
    const { unmount } = render(<OnsiteMessageView message={banner} onDismiss={vi.fn()} onCta={vi.fn()} />);
    expect(document.documentElement.style.getPropertyValue("--sa-campaign-bar")).toBe("48px");
    // The assistant launcher's offset adds both bars.
    expect(ABOVE_BOTTOM_BAR("0.75rem")).toBe(
      "calc(0.75rem + var(--sa-bottom-bar, 0px) + var(--sa-campaign-bar, 0px) + var(--sa-bottom-card, 0px))",
    );
    unmount();
    expect(document.documentElement.style.getPropertyValue("--sa-campaign-bar")).toBe("");
    rect.mockRestore();
  });

  it("can be closed", async () => {
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    render(<OnsiteMessageView message={banner} onDismiss={onDismiss} onCta={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe("campaign bars are page chrome (QA-90)", () => {
  const banner: OnsiteMessage = { ...popup, slot: "BANNER", visitSlot: "BAR" };

  it("takes the announcement's place in the header slot, and gives it back when closed", async () => {
    const { OnsiteAnnouncementSlot } = await import("./OnsiteAnnouncementSlot");
    const { setOnsiteBar } = await import("../lib/onsiteBar");
    const { act } = await import("@testing-library/react");
    render(
      <OnsiteAnnouncementSlot>
        <p>Free delivery over AED 100</p>
      </OnsiteAnnouncementSlot>,
    );
    expect(screen.getByText("Free delivery over AED 100")).toBeInTheDocument();
    act(() => setOnsiteBar({ message: banner, onDismiss: vi.fn(), onCta: vi.fn() }));
    // Wide screens: the bar takes its place. Phones: it stays beside the switchers (owner 2026-12-13).
    expect(
      screen.getByText("Free delivery over AED 100").closest("[data-onsite-slot-announcement]")?.className,
    ).toContain("min-[601px]:hidden");
    const bar = screen.getByRole("region", { name: "Welcome" });
    // In the header: not fixed over the page.
    expect(bar.className).not.toContain("fixed");
    // On phones it takes its own full-width row of the top strip, beside nothing (QA-109).
    expect(bar.closest("[data-onsite-slot]")?.className).toContain("max-[600px]:col-[1/-1]");
    act(() => setOnsiteBar(null));
    expect(screen.getByText("Free delivery over AED 100")).toBeInTheDocument();
  });

  it("has a 44px close", () => {
    render(<OnsiteMessageView message={banner} onDismiss={vi.fn()} onCta={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Close" }).className).toContain("size-11");
  });
});

describe("visits without marketing consent", () => {
  it("are reported once per visit, with no visitor id", async () => {
    vi.resetModules();
    const post = vi.fn().mockResolvedValue({});
    vi.doMock("@/lib/api/apiClient", () => ({ apiGet: vi.fn(), apiPost: post }));
    const { reportNoConsentVisit } = await import("../api/onsite.service");
    const visit = { path: "/", locale: "en", zoneCode: "URD1", sessionId: "s-1" };
    await reportNoConsentVisit(visit);
    await reportNoConsentVisit(visit);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith("/storefront/onsite/no-consent", visit);
    vi.doUnmock("@/lib/api/apiClient");
  });
});
