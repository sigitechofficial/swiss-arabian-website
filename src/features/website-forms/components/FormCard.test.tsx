// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formSource } from "../api/websiteForm.service";
import type { FormField, WebsiteForm } from "../types";
import { FormCard } from "./FormCard";

const { sendWebsiteForm, push } = vi.hoisted(() => ({ sendWebsiteForm: vi.fn(), push: vi.fn() }));
vi.mock("../api/websiteForm.service", async (orig) => ({
  ...(await orig<typeof import("../api/websiteForm.service")>()),
  sendWebsiteForm,
}));
vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({ usePolicyLinks: () => ({}) }));
vi.mock("next/navigation", async (orig) => ({
  ...(await orig<typeof import("next/navigation")>()),
  usePathname: () => "/contact",
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn(), refresh: vi.fn() }),
}));

const field = (key: string, type: FormField["type"], label: string, more: Partial<FormField> = {}): FormField => ({
  key,
  type,
  label,
  help: null,
  placeholder: null,
  required: true,
  half: false,
  photos: false,
  options: null,
  showWhen: null,
  ...more,
});
/** A form staff made: a key of its own, no words of the website's for it. */
const form: WebsiteForm = {
  key: "ask-us",
  version: 1,
  maxFileBytes: 1000,
  sections: [{ key: "you", title: "You", intro: null, fields: [field("email", "EMAIL", "Email address")] }],
  words: { submit: null, thanksTitle: null, thanksBody: null },
};

beforeEach(() => {
  sessionStorage.clear();
  push.mockReset();
  sendWebsiteForm.mockReset().mockResolvedValue({ reference: "MSG-ABC234", next: null });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

function send(button: string) {
  fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "name@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: button }));
}

describe("a form staff made", () => {
  it("says the website's general words while staff wrote none", async () => {
    render(<FormCard form={form} zoneCode="UAE" name="Contact us" />);
    expect(screen.getByRole("form", { name: "Contact us" })).toBeInTheDocument();
    send("Send");
    expect(await screen.findByText("Thank You")).toBeInTheDocument();
    expect(screen.getByText("MSG-ABC234")).toBeInTheDocument();
    expect(sendWebsiteForm.mock.calls[0][0]).toMatchObject({ key: "ask-us", zoneCode: "UAE" });
    expect(push).not.toHaveBeenCalled();
  });

  it("says staff's own words", async () => {
    const words = { submit: "Ask us", thanksTitle: "We got it", thanksBody: "We answer within a day." };
    render(<FormCard form={{ ...form, words }} zoneCode="UAE" />);
    send("Ask us");
    expect(await screen.findByText("We got it")).toBeInTheDocument();
    expect(screen.getByText("We answer within a day.")).toBeInTheDocument();
  });

  it("goes on to the page staff chose", async () => {
    sendWebsiteForm.mockResolvedValue({ reference: "MSG-1", next: { kind: "PAGE", url: "/pages/thanks", label: null } });
    render(<FormCard form={form} zoneCode="UAE" />);
    send("Send");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pages/thanks"));
  });

  it("offers the file staff chose under the thank-you", async () => {
    const url = "https://files.example.com/catalogue.pdf";
    sendWebsiteForm.mockResolvedValue({ reference: "MSG-1", next: { kind: "FILE", url, label: "Our catalogue" } });
    render(<FormCard form={form} zoneCode="UAE" />);
    send("Send");
    expect(await screen.findByRole("link", { name: "Our catalogue" })).toHaveAttribute("href", url);
    expect(push).not.toHaveBeenCalled();
  });
});

describe("when it can be sent", () => {
  const at = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
  const none = { opensAt: null, closesAt: null, full: false, soonText: null, closedText: null };

  it.each([
    ["before it opens", { opensAt: at(2) }, /This form opens on/],
    ["before it opens, in staff's words", { opensAt: at(2), soonText: "Come back in May" }, /Come back in May/],
    ["once it closed", { closesAt: at(-1) }, /This form is closed/],
    ["once it took its last answer", { full: true, closedText: "All seats are gone" }, /All seats are gone/],
  ])("says so %s", (_when, given, text) => {
    render(<FormCard form={{ ...form, availability: { ...none, ...given } }} zoneCode="UAE" />);
    expect(screen.getByRole("status")).toHaveTextContent(text);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("is there while it is open", () => {
    const availability = { ...none, opensAt: at(-1), closesAt: at(60) };
    render(<FormCard form={{ ...form, availability }} zoneCode="UAE" />);
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
  });

  it("opens by itself at its moment", () => {
    vi.useFakeTimers();
    const opensAt = new Date(Date.now() + 5_000).toISOString();
    render(<FormCard form={{ ...form, availability: { ...none, opensAt } }} zoneCode="UAE" />);
    expect(screen.queryByRole("button")).toBeNull();
    act(() => vi.advanceTimersByTime(5_100));
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
    vi.useRealTimers();
  });
});

describe("the newer questions", () => {
  it("sends stars, a second file and a ticked newsletter box", async () => {
    const [section] = form.sections;
    const asked: WebsiteForm = {
      ...form,
      sections: [
        {
          ...section,
          fields: [
            ...section.fields,
            field("stars", "RATING", "How was it?"),
            field("papers", "FILE", "Papers", { maxFiles: 2 }),
            field("news", "MARKETING", "Send me news", { required: false }),
          ],
        },
      ],
    };
    render(<FormCard form={asked} zoneCode="UAE" />);
    fireEvent.click(screen.getByRole("radio", { name: "4 stars" }));
    const files = [new File(["a"], "one.pdf"), new File(["b"], "two.pdf")];
    for (const file of files) fireEvent.change(screen.getByLabelText(/Papers/), { target: { files: [file] } });
    expect(screen.getAllByRole("button", { name: /^Remove/ })).toHaveLength(2);
    const news = screen.getByRole("checkbox", { name: /Send me news/ });
    expect(news).not.toBeChecked();
    fireEvent.click(news);
    send("Send");
    await screen.findByText("Thank You");
    expect(sendWebsiteForm.mock.calls[0][0]).toMatchObject({
      answers: { stars: "4", news: "true" },
      files: { papers: files },
    });
  });
});

describe("where a form is sent from", () => {
  it("names the page without its market, and only the campaign of the address", () => {
    const search = "?utm_source=insta&utm_campaign=eid&utm_term=x&gclid=secret";
    expect(formSource({ pathname: "/contact", search })).toEqual({ page: "/contact", utm_source: "insta", utm_campaign: "eid" });
  });
});
