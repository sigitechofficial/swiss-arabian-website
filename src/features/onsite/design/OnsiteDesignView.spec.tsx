import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OnsiteMessageView } from "../components/OnsiteMessageView";
import type { OnsiteMessage } from "../types";
import { OnsiteDesignView } from "./OnsiteDesignView";
import { countdownParts, resolveDesign, type OnsiteDesign } from "./onsiteDesign";
import { isRtl } from "@/lib/i18n/locales";

const design: OnsiteDesign = {
  version: 1,
  layout: {
    type: "popup",
    position: "center",
    width: 420,
    background: "#fbf7f0",
    textColor: "#2c241d",
    radius: 16,
    padding: 24,
    gap: 12,
    align: "center",
    overlayColor: "#000000",
    overlayOpacity: 45,
    closeOnOverlay: true,
    showClose: true,
    closeColor: "#2c241d",
    animation: "none",
    autoCloseSeconds: 0,
  },
  blocks: [
    { id: "title", type: "text", text: { en: "Big sale", ar: "تخفيضات" }, size: 28, weight: 600, color: "#2c241d" },
    { id: "only-desktop", type: "text", text: { en: "Desktop only" }, size: 14, weight: 400, color: "#2c241d", hideOn: ["mobile"] },
    { id: "code", type: "coupon", code: "SALE20", copyLabel: { en: "Copy" }, copiedLabel: { en: "Copied" }, background: "#ffffff", color: "#2c241d" },
    { id: "cta", type: "button", label: { en: "Shop now" }, action: "link", href: "/products", background: "#b46e57", color: "#ffffff", radius: 24, size: "md", fullWidth: false },
    { id: "later", type: "button", label: { en: "Maybe later" }, action: "close", background: "#ffffff", color: "#2c241d", radius: 24, size: "sm", fullWidth: false },
  ],
};

const message: OnsiteMessage = {
  ruleId: "rule-1",
  slot: "POPUP",
  title: "Plain title",
  body: "",
  design: resolveDesign(design, "en"),
};

describe("popup close button and text", () => {
  const content = (container: HTMLElement) =>
    (container.querySelector("[data-onsite-box]") as HTMLElement).lastElementChild as HTMLElement;

  it("the text starts below the corner close, so a long headline never runs under it", () => {
    const { container } = render(
      <OnsiteDesignView design={resolveDesign(design, "en")} device="desktop" frame="canvas" onClose={vi.fn()} />,
    );
    // 44px close, 4px in from the corner.
    expect(content(container).style.padding).toBe("48px 24px 24px");
  });

  it("keeps the design's own padding when there is no close, or a picture on top takes the corner", () => {
    const noClose = { ...design, layout: { ...design.layout, showClose: false } };
    const { container, unmount } = render(
      <OnsiteDesignView design={resolveDesign(noClose, "en")} device="desktop" frame="canvas" onClose={vi.fn()} />,
    );
    expect(content(container).style.padding).toBe("24px");
    unmount();
    const picture = {
      ...design,
      layout: { ...design.layout, media: { src: "https://cdn.example/top.jpg", position: "top" as const, size: 150, fit: "cover" as const } },
    };
    const second = render(
      <OnsiteDesignView design={resolveDesign(picture, "en")} device="desktop" frame="canvas" onClose={vi.fn()} />,
    );
    expect(content(second.container).style.padding).toBe("24px");
  });
});

describe("OnsiteMessageView with a design", () => {
  it("draws the design instead of the plain message", () => {
    render(<OnsiteMessageView message={message} onDismiss={vi.fn()} onCta={vi.fn()} />);
    expect(screen.getByRole("dialog")).toHaveTextContent("Big sale");
    expect(screen.queryByText("Plain title")).toBeNull();
    expect(screen.getByRole("link", { name: "Shop now" })).toHaveAttribute("href", "/products");
  });

  it("reports the link click, and closes from the close button or a close action", async () => {
    const onDismiss = vi.fn();
    const onCta = vi.fn();
    render(<OnsiteMessageView message={message} onDismiss={onDismiss} onCta={onCta} />);
    await userEvent.click(screen.getByRole("link", { name: "Shop now" }));
    expect(onCta).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Maybe later" }));
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  it("is named by the campaign's headline, not a generic 'Message' (QA-134)", () => {
    render(<OnsiteMessageView message={message} onDismiss={vi.fn()} onCta={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "Plain title" })).toBeInTheDocument();
  });

  it("on a phone: one close in its own row above the heading, no grab handle, focus on the sheet", () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    try {
      render(<OnsiteMessageView message={message} onDismiss={vi.fn()} onCta={vi.fn()} />);
      // One dialog: the sheet. The design inside is not a second one.
      const sheet = screen.getByRole("dialog", { name: "Plain title" });
      expect(screen.getAllByRole("dialog")).toHaveLength(1);
      expect(sheet.querySelector('[data-onsite-message="SHEET"]')).not.toBeNull();
      const closes = screen.getAllByRole("button", { name: "Close" });
      expect(closes).toHaveLength(1);
      const row = closes[0].closest("[data-sheet-close-row]");
      expect(row).not.toBeNull();
      expect(row?.contains(screen.getByText("Big sale"))).toBe(false);
      expect(sheet.querySelector("span.rounded-full")).toBeNull();
      expect(closes[0]).not.toHaveFocus();
    } finally {
      window.matchMedia = matchMedia;
    }
  });
});

describe("OnsiteDesignView", () => {
  it("hides blocks for the device and turns right-to-left for Arabic", () => {
    render(
      <OnsiteDesignView design={resolveDesign(design, "ar", undefined, isRtl)} device="mobile" frame="canvas" onClose={vi.fn()} />,
    );
    expect(screen.getByRole("dialog")).toHaveAttribute("dir", "rtl");
    expect(screen.getByText("تخفيضات")).toBeInTheDocument();
    expect(screen.queryByText("Desktop only")).toBeNull();
  });

  it("selects blocks instead of acting while editing", async () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      <OnsiteDesignView
        design={resolveDesign(design, "en")}
        device="desktop"
        frame="canvas"
        onClose={onClose}
        editing={{ selectedId: null, onSelect }}
      />,
    );
    await userEvent.click(screen.getByText("Big sale"));
    expect(onSelect).toHaveBeenLastCalledWith("title");
    await userEvent.click(screen.getByRole("button", { name: "Maybe later" }));
    expect(onSelect).toHaveBeenLastCalledWith("later");
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("OnsiteDesignView popup over the website (UAE-G373)", () => {
  it("is a modal <dialog> on the page, with focus inside, and Escape closes it", async () => {
    const onClose = vi.fn();
    render(<OnsiteDesignView design={resolveDesign(design, "en")} device="desktop" frame="viewport" onClose={onClose} />);
    const dialog = document.querySelector("dialog") as HTMLDialogElement;
    expect(dialog).not.toBeNull();
    expect(dialog.open).toBe(true);
    expect(dialog.contains(document.activeElement)).toBe(true);
    await userEvent.setup().keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("draws inside the site's own modal when one is passed (Back closes it like every overlay)", () => {
    const onClose = vi.fn();
    const seen: string[] = [];
    render(
      <OnsiteDesignView
        design={resolveDesign(design, "en")}
        device="desktop"
        frame="viewport"
        onClose={onClose}
        modal={({ label, onClose: close, children }) => {
          seen.push(label);
          return (
            <div data-testid="site-modal" onClick={close}>
              {children}
            </div>
          );
        }}
      />,
    );
    expect(document.querySelector("dialog")).toBeNull();
    expect(seen.length).toBeGreaterThan(0);
    expect(document.querySelector('[data-testid="site-modal"]')?.textContent).not.toBe("");
  });

  it("stays a plain box in the admin's canvas", () => {
    render(<OnsiteDesignView design={resolveDesign(design, "en")} device="desktop" frame="canvas" onClose={vi.fn()} />);
    expect(document.querySelector("dialog")).toBeNull();
  });
});

describe("countdownParts", () => {
  it("splits the time left and stops at zero", () => {
    const now = Date.parse("2026-11-18T10:00:00Z");
    expect(countdownParts("2026-11-19T12:30:15Z", now)).toEqual({ days: 1, hours: 2, minutes: 30, seconds: 15 });
    expect(countdownParts("2026-11-18T09:00:00Z", now)).toBeNull();
    expect(countdownParts("not a date", now)).toBeNull();
  });
});

describe("OnsiteDesignView email form", () => {
  const leadDesign: OnsiteDesign = {
    ...design,
    blocks: [
      { id: "title", type: "text", text: { en: "Join us" }, size: 24, weight: 600, color: "#2c241d" },
      {
        id: "form",
        type: "form",
        emailLabel: { en: "Email" },
        emailPlaceholder: { en: "Your email" },
        phone: "off",
        phoneLabel: { en: "Phone" },
        interests: [],
        interestsLabel: { en: "" },
        consentText: { en: "I agree to receive emails" },
        submitLabel: { en: "Subscribe" },
        buttonBackground: "#000000",
        buttonColor: "#ffffff",
        radius: 8,
      },
    ],
    success: { blocks: [{ id: "thanks", type: "text", text: { en: "Thanks!" }, size: 20, weight: 600, color: "#2c241d" }] },
  };

  it("asks for consent, sends the email and then shows the thank-you page", async () => {
    const onLead = vi.fn().mockResolvedValue({ prize: null });
    render(
      <OnsiteDesignView design={resolveDesign(leadDesign, "en")} device="desktop" frame="canvas" onClose={vi.fn()} onLead={onLead} />,
    );
    await userEvent.type(screen.getByLabelText(/Email/), "sara@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please tick the box to agree.");
    expect(onLead).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(onLead).toHaveBeenCalledWith({ email: "sara@example.com", phone: "", interests: [], consent: true });
    expect(await screen.findByText("Thanks!")).toBeInTheDocument();
    expect(screen.queryByText("Join us")).toBeNull();
  });

  it("shows the reason when sending fails", async () => {
    const onLead = vi.fn().mockRejectedValue(new Error("This offer is no longer available."));
    render(
      <OnsiteDesignView design={resolveDesign(leadDesign, "en")} device="desktop" frame="canvas" onClose={vi.fn()} onLead={onLead} />,
    );
    await userEvent.type(screen.getByLabelText(/Email/), "sara@example.com");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("This offer is no longer available.");
  });

  it("words its own checks in the language it is given", async () => {
    const onLead = vi.fn();
    render(
      <OnsiteDesignView
        design={resolveDesign(leadDesign, "ar")}
        device="desktop"
        frame="canvas"
        onClose={vi.fn()}
        onLead={onLead}
        words={{ consentRequired: "يرجى تحديد المربع للموافقة." }}
      />,
    );
    await userEvent.type(screen.getByLabelText(/Email/), "sara@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(screen.getByRole("alert")).toHaveTextContent("يرجى تحديد المربع للموافقة.");
    expect(onLead).not.toHaveBeenCalled();
  });
});

/**
 * UAE-G313: each winner gets a code of their own; where the market confirms sign-ups it works once
 * the email is confirmed, and the thank-you page says so under the code.
 */
describe("OnsiteDesignView prize code waiting for the email (UAE-G313)", () => {
  const prizeDesign: OnsiteDesign = {
    ...design,
    blocks: [
      {
        id: "form",
        type: "form",
        emailLabel: { en: "Email" },
        emailPlaceholder: { en: "Your email" },
        phone: "off",
        phoneLabel: { en: "Phone" },
        interests: [],
        interestsLabel: { en: "" },
        consentText: { en: "I agree to receive emails" },
        submitLabel: { en: "Spin" },
        buttonBackground: "#000000",
        buttonColor: "#ffffff",
        radius: 8,
      },
    ],
    success: {
      blocks: [
        {
          id: "won",
          type: "coupon",
          source: "prize",
          code: "SAMPLE",
          copyLabel: { en: "Copy" },
          copiedLabel: { en: "Copied" },
          background: "#ffffff",
          color: "#2c241d",
        },
      ],
    },
  };

  async function win(confirmEmailToUse: boolean) {
    const onLead = vi.fn().mockResolvedValue({
      prize: { index: 0, label: "10% off", code: "SPIN10-ABCDEFGH", confirmEmailToUse },
    });
    render(
      <OnsiteDesignView design={resolveDesign(prizeDesign, "en")} device="desktop" frame="canvas" onClose={vi.fn()} onLead={onLead} />,
    );
    await userEvent.type(screen.getByLabelText(/Email/), "sara@example.com");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "Spin" }));
    expect(await screen.findByText("SPIN10-ABCDEFGH")).toBeInTheDocument();
  }

  it("says the code works once the email is confirmed", async () => {
    await win(true);
    expect(screen.getByText(/Confirm your email with the link we just sent you/)).toBeInTheDocument();
  });

  it("says nothing more where the code works at once", async () => {
    await win(false);
    expect(screen.queryByText(/Confirm your email/)).toBeNull();
  });
});

describe("brand style (QA-88, QA-94)", () => {
  const draw = (style?: "brand" | "custom") =>
    render(
      <OnsiteDesignView
        design={resolveDesign({ ...design, layout: { ...design.layout, ...(style ? { style } : {}) } }, "en")}
        device="desktop"
        frame="canvas"
        onClose={vi.fn()}
      />,
    );

  it("draws a design without a chosen style in the brand's tokens, never the template's colours", () => {
    draw();
    const button = screen.getByRole("link", { name: "Shop now" });
    expect(button.style.background).toContain("var(--brand-accent");
    expect(button.style.color).toContain("var(--brand-on-accent");
    expect(button.style.borderRadius).toContain("var(--brand-button-radius");
    expect(screen.getByText("Big sale").style.color).toContain("var(--brand-ink");
  });

  it("uses the admin's own colours when they chose custom colours", () => {
    draw("custom");
    const button = screen.getByRole("link", { name: "Shop now" });
    expect(button.style.background).toBe("rgb(180, 110, 87)");
    expect(button.style.borderRadius).toBe("24px");
  });

  it("has a 44px close button", () => {
    draw();
    const close = screen.getByRole("button", { name: "Close" });
    expect(close.style.width).toBe("44px");
    expect(close.style.height).toBe("44px");
  });
});

describe("countdowns never invent a time (QA-90)", () => {
  it("draws nothing for a countdown with no end", () => {
    const timed: OnsiteDesign = {
      ...design,
      blocks: [
        ...design.blocks,
        { id: "timer", type: "countdown", source: "offer", endsAt: "", background: "#000000", color: "#ffffff" },
      ],
    };
    render(<OnsiteDesignView design={resolveDesign(timed, "en")} device="desktop" frame="canvas" onClose={vi.fn()} />);
    expect(screen.queryByLabelText("Time left")).toBeNull();
  });
});

describe("a bar in the header's announcement slot (QA-90)", () => {
  const bar: OnsiteDesign = {
    ...design,
    layout: { ...design.layout, type: "bar", position: "top" },
    blocks: [
      { id: "t", type: "text", text: { en: "The sale ends in" }, size: 14, weight: 600, color: "#ffffff" },
      { id: "timer", type: "countdown", source: "offer", endsAt: new Date(Date.now() + 90_000_000).toISOString(), background: "#000000", color: "#ffffff" },
    ],
  };

  it("is placed by the header, not fixed over the page, with a one-line countdown", () => {
    const { container } = render(
      <OnsiteDesignView design={resolveDesign(bar, "en")} device="mobile" frame="slot" onClose={vi.fn()} />,
    );
    expect(container.innerHTML).not.toContain("position: fixed");
    const timer = screen.getByLabelText("Time left");
    expect(timer.tagName).toBe("SPAN");
    // Each unit is its own isolated piece with a gap (QA-109).
    const parts = [...timer.querySelectorAll("bdi")].map((part) => part.textContent);
    // A phone counts three units: days, hours, minutes while days are left (owner 2026-12-13: cramped).
    expect(parts).toHaveLength(3);
    expect(parts[0]).toBe("1\u00a0d");
    expect(parts[1]).toMatch(/^\d\d\u00a0h$/);
    expect(parts[2]).toMatch(/^\d\d\u00a0m$/);
    expect(timer.getAttribute("dir")).toBeNull();
  });

  it("on a phone's last day it counts hours, minutes and seconds; a desktop bar keeps all four", () => {
    const lastDay: OnsiteDesign = {
      ...bar,
      blocks: bar.blocks.map((block) =>
        block.type === "countdown" ? { ...block, endsAt: new Date(Date.now() + 5_000_000).toISOString() } : block,
      ),
    };
    const { unmount } = render(<OnsiteDesignView design={resolveDesign(lastDay, "en")} device="mobile" frame="slot" onClose={vi.fn()} />);
    const phone = [...screen.getByRole("timer").querySelectorAll("bdi")].map((part) => part.textContent);
    expect(phone).toHaveLength(3);
    expect(phone[0]).toMatch(/\u00a0h$/);
    expect(phone[2]).toMatch(/\u00a0s$/);
    unmount();
    render(<OnsiteDesignView design={resolveDesign(bar, "en")} device="desktop" frame="slot" onClose={vi.fn()} />);
    expect(screen.getByRole("timer").querySelectorAll("bdi")).toHaveLength(4);
  });

  it("keeps the desktop timer on one line that never shrinks", () => {
    render(<OnsiteDesignView design={resolveDesign(bar, "en")} device="desktop" frame="slot" onClose={vi.fn()} />);
    const timer = screen.getByRole("timer");
    expect(timer.style.flexShrink).toBe("0");
    expect(timer.style.flexWrap).toBe("");
  });

  it("on a phone, the label is never squeezed beside the timer: the line wraps and it goes above (QA-134)", () => {
    render(<OnsiteDesignView design={resolveDesign(bar, "en")} device="mobile" frame="slot" onClose={vi.fn()} />);
    const label = screen.getByText("The sale ends in");
    const timer = screen.getByRole("timer");
    const line = timer.parentElement as HTMLElement;
    // The line may wrap, with no gap between its lines; the label keeps its whole width (up to the bar's).
    expect(line.style.flexWrap).toBe("wrap");
    expect(line.style.rowGap).toBe("0px");
    expect(label.style.whiteSpace).toBe("nowrap");
    expect(label.style.maxWidth).toBe("100%");
    // The timer never shrinks or wraps inside itself.
    expect(timer.style.flexShrink).toBe("0");
    expect(timer.style.whiteSpace).toBe("nowrap");
    // Label above timer: two lines of 13px at 1.2 = 31.2px, inside the slot's 32px (QA-90).
    for (const part of [label, timer]) {
      expect(parseFloat(part.style.fontSize) * Number(part.style.lineHeight)).toBeLessThanOrEqual(16);
    }
  });

  it("keeps a desktop bar on one line", () => {
    render(<OnsiteDesignView design={resolveDesign(bar, "en")} device="desktop" frame="slot" onClose={vi.fn()} />);
    expect((screen.getByRole("timer").parentElement as HTMLElement).style.flexWrap).toBe("nowrap");
  });

  it("keeps the close button outside the text flow: the line leaves it 44px (QA-109)", () => {
    render(<OnsiteDesignView design={resolveDesign(bar, "en")} device="desktop" frame="slot" onClose={vi.fn()} />);
    const line = screen.getByLabelText("Time left").parentElement as HTMLElement;
    // 44px for the × plus an 8px gap, and the line never spills past its ends on a narrow phone.
    expect(line.style.paddingInlineEnd).toBe("52px");
    expect(line.style.justifyContent).toBe("safe center");
    expect(screen.getByRole("button", { name: "Close" }).style.position).toBe("absolute");
  });

  it("keeps the label on one line that shrinks with an ellipsis on desktop, never one letter per line (QA-109)", () => {
    render(<OnsiteDesignView design={resolveDesign(bar, "en")} device="desktop" frame="slot" onClose={vi.fn()} />);
    const label = screen.getByText("The sale ends in");
    expect(label.style.whiteSpace).toBe("nowrap");
    expect(label.style.textOverflow).toBe("ellipsis");
    expect(label.style.minWidth).toBe("0px");
  });

  it("adds no landmark of its own in the slot: the host names the bar once, so it is announced once", () => {
    const { unmount } = render(<OnsiteDesignView design={resolveDesign(bar, "en")} device="mobile" frame="slot" onClose={vi.fn()} />);
    expect(screen.queryByRole("region")).toBeNull();
    unmount();
    // Outside the slot the bar still names itself.
    render(<OnsiteDesignView design={resolveDesign(bar, "en")} device="mobile" frame="canvas" onClose={vi.fn()} />);
    expect(screen.getByRole("region", { name: "Message" })).toBeInTheDocument();
  });

  it("is named by the campaign's own headline in the shopper's language, not a generic word (QA-134)", async () => {
    const { OnsiteBarView } = await import("../components/OnsiteMessageView");
    const barMessage: OnsiteMessage = {
      ruleId: "rule-bar",
      slot: "BANNER",
      visitSlot: "BAR",
      title: "The sale ends in",
      body: "",
      design: resolveDesign(bar, "en"),
    };
    const { unmount } = render(<OnsiteBarView message={barMessage} onDismiss={vi.fn()} onCta={vi.fn()} placement="slot" />);
    expect(screen.getAllByRole("region").map((region) => region.getAttribute("aria-label"))).toEqual(["The sale ends in"]);
    unmount();
    // A design with no text at all still has a name.
    render(<OnsiteBarView message={{ ...barMessage, title: " " }} onDismiss={vi.fn()} onCta={vi.fn()} placement="slot" />);
    expect(screen.getByRole("region", { name: "Message" })).toBeInTheDocument();
  });

  it("isolates Arabic units so they never run into the numbers (QA-109)", () => {
    const arabic: OnsiteDesign = { ...bar, blocks: [{ ...bar.blocks[0], text: { en: "The sale ends in", ar: "ينتهي العرض خلال" } } as OnsiteDesign["blocks"][number], bar.blocks[1]] };
    render(
      <OnsiteDesignView
        design={resolveDesign(arabic, "ar", undefined, (language) => language === "ar")}
        device="mobile"
        frame="slot"
        onClose={vi.fn()}
        words={{ days: "يوم", hours: "ساعة", minutes: "دقيقة", seconds: "ثانية" }}
      />,
    );
    const parts = [...screen.getByLabelText("Time left").querySelectorAll("bdi")].map((part) => part.textContent);
    expect(parts[0]).toBe("1\u00a0يوم");
    expect(parts[1]).toMatch(/^\d\d\u00a0ساعة$/);
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});

describe("a bar tied to an offer opens the offer (owner, 2026-12-11)", () => {
  const bar: OnsiteDesign = {
    ...design,
    layout: { ...design.layout, type: "bar", position: "top" },
    blocks: [{ id: "t", type: "text", text: { en: "Spend more, save more" }, size: 14, weight: 600, color: "#ffffff" }],
  };

  it("makes the whole line a link to the offer's page when the bar has no link of its own", () => {
    const resolved = { ...resolveDesign(bar, "en"), offerHref: "/offers/SPEND" };
    render(<OnsiteDesignView design={resolved} device="mobile" frame="slot" onClose={vi.fn()} />);
    expect(screen.getByRole("link", { name: /Spend more, save more/ })).toHaveAttribute("href", "/offers/SPEND");
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("keeps the admin's own link", () => {
    const own: OnsiteDesign = { ...bar, blocks: [...bar.blocks, design.blocks[3]] };
    render(<OnsiteDesignView design={{ ...resolveDesign(own, "en"), offerHref: "/offers/SPEND" }} device="desktop" frame="slot" onClose={vi.fn()} />);
    expect(screen.getByRole("link", { name: "Shop now" })).toHaveAttribute("href", "/products");
    expect(screen.queryByRole("link", { name: /Spend more/ })).toBeNull();
  });
});

describe("campaign links follow the page's market and language", () => {
  it("adds the prefix to site paths and leaves other links as written", async () => {
    const { withLocalLinks } = await import("./onsiteDesign");
    const localize = (href: string) => (href.startsWith("/") ? `/~URD1/ar${href}` : href);
    const out = withLocalLinks({ ...resolveDesign(design, "en"), offerHref: "/offers/SPEND" }, localize);
    expect(out.offerHref).toBe("/~URD1/ar/offers/SPEND");
    expect(out.blocks.find((block) => block.id === "cta")).toMatchObject({ href: "/~URD1/ar/products" });
  });
});
