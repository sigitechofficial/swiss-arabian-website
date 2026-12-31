import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  fetchSitePage: vi.fn(),
  fetchSitePagePreview: vi.fn(),
  fetchSitePages: vi.fn(),
  fetchMarketPolicies: vi.fn(),
}));
const { fetchWebsiteForm } = vi.hoisted(() => ({ fetchWebsiteForm: vi.fn() }));
vi.mock("@/features/website-forms/api/websiteForm.service", () => ({ fetchWebsiteForm }));
vi.mock("@/features/cms/utils/serverContentTokens", () => ({ serverContentTokenValues: async () => ({}) }));

vi.mock("@/lib/seo/requestMarket", () => ({
  resolveRequestCatalogMarket: async () => ({ locale: "en", zoneCode: "UAE" }),
}));
vi.mock("@/lib/i18n/messages", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/i18n/messages")>()),
  getTranslator: async () => (key: string) => (key === "home" ? "Home" : "Contact details"),
}));
vi.mock("@/features/catalog/components/CatalogJsonLd", () => ({
  breadcrumbJsonLd: () => ({}),
  CatalogJsonLd: () => null,
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  permanentRedirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("./api/sitePages.service", () => api);

import { SitePageRouteBase, type SitePageFormViewProps, type SitePageViewProps } from "./sitePageRouteBase";

const page = {
  title: "Privacy policy",
  path: "/policies/privacy-policy",
  bodyHtml: "<p>Text</p>",
  templateSuffix: null,
};

function View({ page: p, locale, contactDetailsLabel, isPolicy }: SitePageViewProps) {
  return (
    <p data-testid="view" data-policy={isPolicy ? "" : undefined}>
      {p.title} · {locale} · {contactDetailsLabel}
    </p>
  );
}
function FormView({ page: p, form, zoneCode }: SitePageFormViewProps) {
  return (
    <p data-testid="form-view">
      {p.title} / {form.key} / {zoneCode}
    </p>
  );
}
function Notice({ preview }: { preview: { number: number } }) {
  return <p data-testid="notice">v{preview.number}</p>;
}

beforeEach(() => {
  api.fetchSitePage.mockReset();
  api.fetchSitePagePreview.mockReset();
  api.fetchSitePages.mockReset().mockResolvedValue([]);
  api.fetchMarketPolicies.mockReset().mockResolvedValue({});
  fetchWebsiteForm.mockReset().mockResolvedValue(null);
});

describe("SitePageRouteBase", () => {
  it("renders the brand's view (not a fixed one)", async () => {
    api.fetchSitePage.mockResolvedValue(page);
    render(await SitePageRouteBase({ kind: "POLICY", handle: "privacy-policy", View, FormView, PreviewNotice: Notice }));
    expect(screen.getByTestId("view")).toHaveTextContent("Privacy policy · en · Contact details");
    expect(screen.queryByTestId("notice")).toBeNull();
  });

  it("shows the form staff put on a page, in the brand's view for it", async () => {
    api.fetchSitePage.mockResolvedValue({ ...page, title: "Wholesale", formKey: "wholesale" });
    fetchWebsiteForm.mockResolvedValue({ key: "wholesale", version: 1, maxFileBytes: 1, sections: [] });
    render(await SitePageRouteBase({ kind: "PAGE", handle: "wholesale", View, FormView, PreviewNotice: Notice }));
    expect(fetchWebsiteForm).toHaveBeenCalledWith("wholesale", "UAE", "en");
    expect(screen.getByTestId("form-view")).toHaveTextContent("Wholesale / wholesale / UAE");
    expect(screen.queryByTestId("view")).toBeNull();
  });

  it("shows a page at its fixed address without going there again", async () => {
    api.fetchSitePages.mockResolvedValue([{ kind: "PAGE", handle: "faqs", path: "/pages/faqs", locales: ["en"], titles: {} }]);
    api.fetchSitePage.mockResolvedValue({ ...page, title: "FAQs", locale: "en" });
    const route = (address?: string) =>
      SitePageRouteBase({ kind: "PAGE", handle: "faqs", address, View, FormView, PreviewNotice: Notice });
    render(await route("/faq"));
    expect(screen.getByTestId("view")).toHaveTextContent("FAQs");
    await expect(route()).rejects.toThrow("REDIRECT");
  });

  it("shows the page's text only while its form is off", async () => {
    api.fetchSitePage.mockResolvedValue({ ...page, formKey: "wholesale" });
    render(await SitePageRouteBase({ kind: "PAGE", handle: "wholesale", View, FormView, PreviewNotice: Notice }));
    expect(screen.getByTestId("view")).toBeInTheDocument();
    expect(screen.queryByTestId("form-view")).toBeNull();
  });

  it("shows the brand's preview notice for an admin preview link", async () => {
    api.fetchSitePagePreview.mockResolvedValue({ ...page, preview: { number: 3, label: "x", status: "DRAFT", effectiveFrom: null } });
    render(
      await SitePageRouteBase({
        kind: "PAGE",
        handle: "about",
        previewParams: { previewVersion: "1", previewExp: "2", previewToken: "t" },
        View,
        FormView,
        PreviewNotice: Notice,
      }),
    );
    expect(screen.getByTestId("notice")).toHaveTextContent("v3");
  });

  it("adds the market's contact details to a contact page that has no text of its own", async () => {
    api.fetchSitePage
      .mockResolvedValueOnce({ ...page, title: "Contact", bodyHtml: "<p> </p>", templateSuffix: "contact" })
      .mockResolvedValueOnce({ ...page, title: "Contact information" });
    render(await SitePageRouteBase({ kind: "PAGE", handle: "contact", View, FormView, PreviewNotice: Notice }));
    expect(api.fetchSitePage).toHaveBeenCalledTimes(2);
    expect(api.fetchSitePage).toHaveBeenLastCalledWith("POLICY", "contact-information", "en", "UAE");
  });

  it("does not repeat the contact details on a contact page that gives them itself (UAE-G185)", async () => {
    api.fetchSitePage.mockResolvedValue({
      ...page,
      title: "GET IN TOUCH",
      bodyHtml: "<div><p>WhatsApp us at +9718006177.</p></div>",
      templateSuffix: "new-contact-us-page",
    });
    render(await SitePageRouteBase({ kind: "PAGE", handle: "contact-us", View, FormView, PreviewNotice: Notice }));
    expect(api.fetchSitePage).toHaveBeenCalledTimes(1);
  });

  it("a page the market names as one of its policies is shown as a legal text", async () => {
    api.fetchMarketPolicies.mockResolvedValue({ PRIVACY: "/pages/privacy-policy" });
    api.fetchSitePage.mockResolvedValue({ ...page, path: "/pages/privacy-policy" });
    render(await SitePageRouteBase({ kind: "PAGE", handle: "privacy-policy", View, FormView, PreviewNotice: Notice }));
    expect(screen.getByTestId("view")).toHaveAttribute("data-policy");
  });

  it("a plain page is not a legal text, and a failed policy list changes nothing", async () => {
    api.fetchMarketPolicies.mockRejectedValue(new Error("down"));
    api.fetchSitePage.mockResolvedValue({ ...page, title: "Our story", path: "/pages/our-story" });
    render(await SitePageRouteBase({ kind: "PAGE", handle: "our-story", View, FormView, PreviewNotice: Notice }));
    expect(screen.getByTestId("view")).not.toHaveAttribute("data-policy");
  });

  it("answers not found for an unknown page", async () => {
    api.fetchSitePage.mockResolvedValue(null);
    await expect(
      SitePageRouteBase({ kind: "PAGE", handle: "nope", View, FormView, PreviewNotice: Notice }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
