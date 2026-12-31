// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";
import type { FormField, WebsiteForm as Definition } from "../types";
import { WebsiteForm } from "./WebsiteForm";

const sendWebsiteForm = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());
vi.mock("../api/websiteForm.service", async (orig) => ({
  ...(await orig<typeof import("../api/websiteForm.service")>()),
  sendWebsiteForm,
}));
vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({ usePolicyLinks: () => ({}) }));
vi.mock("next/navigation", async (orig) => ({
  ...(await orig<typeof import("next/navigation")>()),
  usePathname: () => "/join-our-team",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), refresh }),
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
const form: Definition = {
  key: "join-our-team",
  version: 1,
  maxFileBytes: 1000,
  sections: [
    {
      key: "team",
      title: "Choose your team",
      intro: null,
      fields: [
        field("team", "PILLS", "Team", {
          options: [
            { value: "retail", label: "Retail stores", note: null, icon: null },
            { value: "office", label: "Office", note: null, icon: null },
          ],
        }),
        field("city", "TEXT", "Which city?", { showWhen: { field: "team", in: ["retail"] } }),
      ],
    },
    {
      key: "you",
      title: "About you",
      intro: null,
      fields: [field("email", "EMAIL", "Email address"), field("agree", "CONSENT", "I agree")],
    },
  ],
};

beforeEach(() => {
  sessionStorage.clear();
  sendWebsiteForm.mockReset();
  refresh.mockReset();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

const press = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const page = (name: string) => screen.findByRole("heading", { name: new RegExp(`^${name}$`, "i") });

async function toLastPage() {
  const view = render(<WebsiteForm form={form} zoneCode="UAE" />);
  fireEvent.click(screen.getByRole("radio", { name: /Office/ }));
  press(/^Continue/);
  await page("About you");
  fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "name@example.com" } });
  press(/^Review my answers/i);
  await page("Check and send");
  return view;
}

describe("a website form", () => {
  it("stays on the page until its questions are answered, and asks what the answers call for", async () => {
    render(<WebsiteForm form={form} zoneCode="UAE" />);
    press(/^Continue/);
    expect(await page("Choose your team")).toBeTruthy();
    expect(screen.getAllByText("Please choose an answer.").length).toBeGreaterThan(0);
    expect(screen.queryByLabelText(/Which city/)).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /Retail stores/ }));
    expect(screen.getByLabelText(/Which city/)).toBeTruthy();
  });

  it("sends once agreed, and gives the reference number", async () => {
    sendWebsiteForm.mockResolvedValue({ reference: "JOB-ABC234" });
    await toLastPage();
    press(/^Send application/i);
    expect(sendWebsiteForm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
    press(/^Send application/i);
    expect(await screen.findByText("JOB-ABC234")).toBeTruthy();
    expect(sendWebsiteForm.mock.calls[0][0]).toMatchObject({
      key: "join-our-team",
      zoneCode: "UAE",
      answers: { team: "office", email: "name@example.com", agree: "true" },
      files: {},
    });
    expect(sessionStorage.length).toBe(0);
  });

  it("a save still waiting when the form is sent never writes the answers back", async () => {
    // The slowest phone: whatever still waits runs right after the draft was cleared.
    const waiting = new Map<unknown, () => void>();
    const { setTimeout: later, clearTimeout: stop } = window;
    vi.spyOn(window, "setTimeout").mockImplementation(((run: () => void, delay?: number) => {
      const id = later(run, delay);
      if (delay === 200) waiting.set(id, run);
      return id;
    }) as typeof window.setTimeout);
    vi.spyOn(window, "clearTimeout").mockImplementation((id) => {
      waiting.delete(id);
      stop(id);
    });
    const remove = Storage.prototype.removeItem;
    const cleared = vi.spyOn(Storage.prototype, "removeItem").mockImplementation(function (this: Storage, key) {
      remove.call(this, key);
      for (const run of waiting.values()) run();
    });
    sendWebsiteForm.mockResolvedValue({ reference: "JOB-ABC234" });
    try {
      await toLastPage();
      fireEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
      press(/^Send application/i);
      expect(await screen.findByText("JOB-ABC234")).toBeTruthy();
      expect(cleared).toHaveBeenCalled();
      expect(sessionStorage.length).toBe(0);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("keeps the answers when sending fails, and a retry is the same request", async () => {
    sendWebsiteForm.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ reference: "JOB-XYZ789" });
    await toLastPage();
    fireEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
    press(/^Send application/i);
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(screen.getAllByText("name@example.com").length).toBeGreaterThan(0);
    press(/^(Try again|Send application)/i);
    expect(await screen.findByText("JOB-XYZ789")).toBeTruthy();
    const [first, second] = sendWebsiteForm.mock.calls.map(([input]) => input.requestId);
    expect(second).toBe(first);
  });

  it("the Back button has a picture where its word is hidden (BUG-080)", async () => {
    await toLastPage();
    const back = screen.getByRole("button", { name: "Back" });
    expect(back.querySelector("svg")?.getAttribute("class")).toContain("md:hidden");
  });

  it("goes back to the page of an answer the server refuses", async () => {
    sendWebsiteForm.mockRejectedValue(
      new ApiClientError(400, {
        code: "WEBSITE_FORM_ANSWERS_INVALID",
        message: "x",
        context: { problems: { email: "INVALID" } },
      } as never),
    );
    await toLastPage();
    fireEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
    press(/^Send application/i);
    expect(await page("About you")).toBeTruthy();
    expect(screen.getAllByText(/check your email address/i).length).toBeGreaterThan(0);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("reads the form again when staff added a question meanwhile, and keeps the answers", async () => {
    sendWebsiteForm.mockRejectedValue(
      new ApiClientError(400, {
        code: "WEBSITE_FORM_ANSWERS_INVALID",
        message: "x",
        context: { problems: { visa: "REQUIRED" } },
      } as never),
    );
    const { rerender } = await toLastPage();
    fireEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
    press(/^Send application/i);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    const [first, you] = form.sections;
    const changed = { ...form, version: 2, sections: [first, { ...you, fields: [...you.fields, field("visa", "TEXT", "Visa status")] }] };
    rerender(<WebsiteForm form={changed} zoneCode="UAE" />);
    press(/^(Try again|Send application)/i);
    expect(await page("About you")).toBeTruthy();
    expect(screen.getByLabelText(/Visa status/)).toBeTruthy();
    expect((screen.getByLabelText(/Email address/) as HTMLInputElement).value).toBe("name@example.com");
  });
});
