// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WebsiteForm } from "../types";
import { formSectionConfig } from "../utils/formSectionConfig";
import { FormByKey } from "./FormByKey";
import { FormSection } from "./FormSection";

const { fetchWebsiteForm, sendWebsiteForm, countFormView, adFormSent, googleFormSent } = vi.hoisted(() => ({
  fetchWebsiteForm: vi.fn(),
  sendWebsiteForm: vi.fn(),
  countFormView: vi.fn(),
  adFormSent: vi.fn(),
  googleFormSent: vi.fn(),
}));
vi.mock("../api/websiteForm.service", async (orig) => ({
  ...(await orig<typeof import("../api/websiteForm.service")>()),
  fetchWebsiteForm,
  sendWebsiteForm,
  countFormView,
}));
vi.mock("@/lib/analytics/adEvents", () => ({ adFormSent }));
vi.mock("@/lib/analytics/googleEvents", () => ({ googleFormSent }));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({ useSelectedCatalogMarket: () => ({ zoneCode: "UAE" }) }));
vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({ usePolicyLinks: () => ({}) }));
vi.mock("next/navigation", async (orig) => ({
  ...(await orig<typeof import("next/navigation")>()),
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const form = (key: string): WebsiteForm => ({
  key,
  version: 1,
  maxFileBytes: 1000,
  sections: [
    {
      key: "you",
      title: "You",
      intro: null,
      fields: [
        { key: "email", type: "EMAIL", label: "Email address", help: null, placeholder: null, required: true, half: false, photos: false, options: null, showWhen: null },
      ],
    },
  ],
});

let look: (() => void)[] = [];
beforeEach(() => {
  look = [];
  sessionStorage.clear();
  vi.clearAllMocks();
  fetchWebsiteForm.mockImplementation((key: string) => Promise.resolve(form(key)));
  sendWebsiteForm.mockResolvedValue({ reference: "GIF-ABC234", next: null });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
        look.push(() => tell([{ isIntersecting: true }]));
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const page = (children: ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>);

describe("a form in a page section", () => {
  it("leaves the whole section out while the form is off", async () => {
    fetchWebsiteForm.mockResolvedValue(null);
    const { container } = page(<FormSection config={{ formKey: "gifts", heading: "Order gifts" }} />);
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("gives two forms of one page fields of their own", async () => {
    page(
      <>
        <FormSection config={{ formKey: "gifts" }} />
        <FormByKey formKey="events" />
      </>,
    );
    await vi.waitFor(() => expect(screen.getAllByLabelText(/Email address/)).toHaveLength(2));
    const boxes = screen.getAllByLabelText(/Email address/);
    expect(new Set(boxes.map((box) => box.id)).size).toBe(2);
  });

  it("is counted once when it is seen, and told to the ads and Google by its key only once it was sent", async () => {
    const onSent = vi.fn();
    page(<FormByKey formKey="fairs" onSent={onSent} />);
    const box = await screen.findByLabelText(/Email address/);
    expect(countFormView).not.toHaveBeenCalled();
    act(() => look.forEach((tell) => tell()));
    act(() => look.forEach((tell) => tell()));
    expect(countFormView.mock.calls).toEqual([["fairs", "UAE"]]);

    fireEvent.change(box, { target: { value: "name@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await vi.waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));
    expect(adFormSent.mock.calls).toEqual([["fairs"]]);
    expect(googleFormSent.mock.calls).toEqual([["fairs"]]);
    // The page goes on around it: its thank-you leads nowhere else.
    expect(screen.getByText("GIF-ABC234")).toBeVisible();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("formSectionConfig", () => {
  it("needs a form", () => {
    expect(formSectionConfig({ heading: "Hello" })).toBeNull();
    expect(formSectionConfig({ formKey: "gifts", heading: "  " })).toEqual({ formKey: "gifts", eyebrow: null, heading: null, body: null });
  });
});
