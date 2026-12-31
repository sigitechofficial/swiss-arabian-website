// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";
import type { FormField, WebsiteForm } from "@/features/website-forms/types";
import { OneCardFormPage } from "./OneCardFormPage";

const sendWebsiteForm = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());
vi.mock("@/features/website-forms/api/websiteForm.service", async (orig) => ({
  ...(await orig<typeof import("@/features/website-forms/api/websiteForm.service")>()),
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
const choice = (value: string, label: string, note: string | null = null) => ({ value, label, note, icon: null });
const form: WebsiteForm = {
  key: "join-our-team",
  version: 1,
  maxFileBytes: 1000,
  sections: [
    {
      key: "team",
      title: "Choose your team",
      intro: null,
      fields: [
        field("team", "CARDS", "Team", { options: [choice("retail", "Retail stores", "Welcome customers"), choice("office", "Office")] }),
        field("languages", "MULTI", "Languages", {
          options: [choice("ar", "Arabic"), choice("en", "English")],
          showWhen: { field: "team", in: ["retail"] },
        }),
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
const page = {
  form,
  zoneCode: "UAE",
  hero: { eyebrow: null, title: "Join our team", intro: null, image: "/x.webp", mobileImage: null, imageAlt: null },
  others: null,
};

beforeEach(() => {
  sessionStorage.clear();
  sendWebsiteForm.mockReset().mockResolvedValue({ reference: "JOB-ABC234" });
  refresh.mockReset();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

const press = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const option = (name: RegExp) => fireEvent.click(screen.getByRole("option", { name }));

/** Both choices: the single one closes its list, the one with ticks stays open for more. */
function choose() {
  expect(screen.queryByRole("radio")).toBeNull();
  fireEvent.click(screen.getByRole("combobox", { name: /Team/ }));
  expect(screen.getByRole("option", { name: /Retail stores/ }).textContent).toContain("Welcome customers");
  option(/Retail stores/);
  expect(screen.queryByRole("listbox")).toBeNull();
  fireEvent.click(screen.getByRole("combobox", { name: /Languages/ }));
  option(/Arabic/);
  option(/English/);
  press(/^Done$/i);
}
const sent = { team: "retail", languages: ["ar", "en"], email: "name@example.com", agree: "true" };
const email = () => fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "name@example.com" } });

describe("the form page", () => {
  it("has one button: it says what is missing, goes there, then sends", async () => {
    render(<OneCardFormPage {...page} />);
    expect(screen.queryByRole("button", { name: /^Continue|review/i })).toBeNull();
    press(/^Send application/i);
    expect(screen.getByRole("alert").textContent).toMatch(/^3 answers missing$/);
    expect(document.activeElement?.id).toBe("form-team");
    fireEvent.click(screen.getByRole("combobox", { name: /Team/ }));
    option(/Retail stores/);
    expect(screen.getAllByRole("status").map((note) => note.textContent)).toContain("Languages");
    choose();
    email();
    fireEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
    press(/^Send application/i);
    expect(await screen.findByText("JOB-ABC234")).toBeTruthy();
    expect(sendWebsiteForm.mock.calls[0][0].answers).toEqual(sent);
  });

  it("checks a field when it is left, but not one nobody touched", () => {
    render(<OneCardFormPage {...page} />);
    const box = screen.getByLabelText(/Email address/);
    fireEvent.blur(box);
    expect(box.getAttribute("aria-invalid")).toBeNull();
    fireEvent.change(box, { target: { value: "name@" } });
    fireEvent.blur(box);
    expect(box.getAttribute("aria-invalid")).toBe("true");
    email();
    expect(box.getAttribute("aria-invalid")).toBeNull();
    fireEvent.change(box, { target: { value: "" } });
    fireEvent.blur(box);
    expect(screen.getByText("Required")).toBeTruthy();
  });
});

describe("sending the form", () => {
  const send = () => {
    fireEvent.click(screen.getByRole("combobox", { name: /Team/ }));
    option(/Office/);
    email();
    fireEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
    press(/^Send application/i);
  };
  const refused = (problems: Record<string, string>) =>
    new ApiClientError(400, { code: "WEBSITE_FORM_ANSWERS_INVALID", message: "x", context: { problems } } as never);

  it("asks nothing the answers do not call for, and forgets the answers once sent", async () => {
    render(<OneCardFormPage {...page} />);
    send();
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
    try {
      render(<OneCardFormPage {...page} />);
      send();
      expect(await screen.findByText("JOB-ABC234")).toBeTruthy();
      expect(cleared).toHaveBeenCalled();
      expect(sessionStorage.length).toBe(0);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("keeps the answers when sending fails, and a retry is the same request", async () => {
    sendWebsiteForm.mockReset().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ reference: "JOB-XYZ789" });
    render(<OneCardFormPage {...page} />);
    send();
    expect(await screen.findByRole("button", { name: /^Try again/i })).toBeTruthy();
    expect((screen.getByLabelText(/Email address/) as HTMLInputElement).value).toBe("name@example.com");
    press(/^Try again/i);
    expect(await screen.findByText("JOB-XYZ789")).toBeTruthy();
    const [first, second] = sendWebsiteForm.mock.calls.map(([input]) => input.requestId);
    expect(second).toBe(first);
  });

  it("goes to an answer the server refuses", async () => {
    sendWebsiteForm.mockReset().mockRejectedValue(refused({ email: "INVALID" }));
    render(<OneCardFormPage {...page} />);
    send();
    expect(await screen.findByText(/check your email address/i)).toBeTruthy();
    expect(document.activeElement?.id).toBe("form-email");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("reads the form again when staff added a question meanwhile, and keeps the answers", async () => {
    sendWebsiteForm.mockReset().mockRejectedValue(refused({ visa: "REQUIRED" }));
    const { rerender } = render(<OneCardFormPage {...page} />);
    send();
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    const [first, you] = form.sections;
    const changed = { ...form, version: 2, sections: [first, { ...you, fields: [...you.fields, field("visa", "TEXT", "Visa status")] }] };
    rerender(<OneCardFormPage {...page} form={changed} />);
    press(/^(Try again|Send application)/i);
    expect(document.activeElement?.id).toBe("form-visa");
    expect((screen.getByLabelText(/Email address/) as HTMLInputElement).value).toBe("name@example.com");
  });
});

describe("a file", () => {
  const withFile = { ...page, form: { ...form, sections: [{ key: "cv", title: "Your CV", intro: null, fields: [field("cv", "FILE", "Your CV")] }] } };

  it("that is missing makes its box red until one is chosen", () => {
    render(<OneCardFormPage {...withFile} />);
    const box = () => screen.getByLabelText(/Your CV/, { selector: "input" });
    expect(box().parentElement?.className).not.toContain("--sa-action-danger");
    press(/^Send application/i);
    expect(box().getAttribute("aria-invalid")).toBe("true");
    expect(box().parentElement?.className).toContain("border-[var(--sa-action-danger)]");
    fireEvent.change(box(), { target: { files: [new File(["x"], "cv.pdf")] } });
    expect(screen.getByText("cv.pdf")).toBeTruthy();
    expect(screen.queryByText("Required")).toBeNull();
  });
});

describe("the page's few words", () => {
  const optional = { required: false };
  const more = {
    ...page,
    hero: { ...page.hero, eyebrow: "Careers", intro: "Tell us about you. We will be in touch." },
    form: {
      ...form,
      sections: [
        ...form.sections,
        {
          key: "more",
          title: "Your work",
          intro: "A rough picture is enough.",
          fields: [
            field("stores_count", "NUMBER", "Number of stores", { help: "Enter 0 if you have none yet." }),
            field("sells", "PILLS", "Do you sell perfume?", { options: [choice("yes", "Yes"), choice("no", "No")] }),
            field("brands", "TEXT", "Which brands?", { ...optional, placeholder: "The main ones", showWhen: { field: "sells", in: ["yes"] } }),
            field("site", "URL", "Website", { ...optional, help: "Only if you have one." }),
          ],
        },
      ],
    },
  };
  const link = () => screen.queryByRole("button", { name: /^Optional details$/ });

  it("leave out the eyebrow, the second sentence, the introductions and the notes on optional", () => {
    render(<OneCardFormPage {...more} />);
    expect(screen.getByText("Tell us about you.")).toBeTruthy();
    for (const gone of [/Careers/, /We will be in touch/, /A rough picture/, /Every question needs/, /Your answers stay/])
      expect(screen.queryByText(gone)).toBeNull();
    expect(screen.queryByRole("button", { name: /clear my answers/i })).toBeNull();
    press(/^Optional details$/);
    // The help is still read out with the field.
    const site = screen.getByLabelText(/Website/);
    const help = document.getElementById(site.getAttribute("aria-describedby") ?? "");
    expect(help?.textContent).toBe("Only if you have one.");
    expect(help?.className).toBe("sr-only");
  });

  it("keep optional questions behind one link, which gives its place to them", () => {
    render(<OneCardFormPage {...more} />);
    expect(screen.queryByLabelText(/Website/)).toBeNull();
    press(/^Optional details$/);
    expect(link()).toBeNull();
    expect(document.activeElement?.textContent).toBe("Optional details");
  });

  it("show an optional question beside the answer that brings it up, and say so under it", () => {
    render(<OneCardFormPage {...more} />);
    fireEvent.click(screen.getByRole("combobox", { name: /Do you sell perfume/ }));
    option(/Yes/);
    expect(screen.getByLabelText(/Which brands/).getAttribute("placeholder")).toBe("The main ones");
    expect(screen.getByText("Optional")).toBeTruthy();
    expect(link()).toBeTruthy();
  });

  it("name the groups for a screen reader only, around their own questions", () => {
    render(<OneCardFormPage {...more} />);
    const work = screen.getByRole("group", { name: "Your work" });
    expect(work.contains(screen.getByLabelText(/Number of stores/))).toBe(true);
    expect(work.contains(screen.getByRole("combobox", { name: /Team/ }))).toBe(false);
    expect(screen.getByRole("heading", { name: "Your work" }).className).toBe("sr-only");
  });

  it("put a long text in the half line left free beside the question before it", () => {
    const long = field("note", "LONG_TEXT", "Anything else?");
    const width = (fields: FormField[]) => {
      const { unmount } = render(<OneCardFormPage {...page} form={{ ...form, sections: [{ key: "a", title: "A", intro: null, fields }] }} />);
      const look = screen.getByLabelText(/Anything else/).closest(".grid")?.className ?? "";
      unmount();
      return look.includes("col-span-full") ? "whole" : "half";
    };
    expect(width([field("one", "TEXT", "One"), long])).toBe("half");
    expect(width([field("one", "TEXT", "One"), field("two", "TEXT", "Two"), long])).toBe("whole");
  });

  it("say under the number of stores what to type for none, not in the light placeholder", () => {
    render(<OneCardFormPage {...more} />);
    expect(screen.getByLabelText(/Number of stores/).getAttribute("placeholder")).toBeNull();
    expect(screen.getByText("0 if none")).toBeTruthy();
  });

  it("open what was answered earlier", async () => {
    const { unmount } = render(<OneCardFormPage {...more} />);
    press(/^Optional details$/);
    fireEvent.change(screen.getByLabelText(/Website/), { target: { value: "example.com" } });
    await new Promise((done) => setTimeout(done, 250));
    unmount();
    render(<OneCardFormPage {...more} />);
    expect((screen.getByLabelText(/Website/) as HTMLInputElement).value).toBe("example.com");
  });

  it("lead from the one line above Send to the first missing answer", () => {
    render(<OneCardFormPage {...more} />);
    press(/^Send application/i);
    screen.getByRole("button", { name: /^Send/i }).focus();
    press(/answers missing$/);
    expect(document.activeElement?.id).toBe("form-team");
  });
});
