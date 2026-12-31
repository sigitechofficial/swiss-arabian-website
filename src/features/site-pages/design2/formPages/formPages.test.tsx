// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FormField, WebsiteForm } from "@/features/website-forms/types";
import { FoldingFormPage } from "./FoldingFormPage";
import { FormPageOptions } from "./FormPageOptions";
import { OneCardFormPage } from "./OneCardFormPage";
import { OpenCardsFormPage } from "./OpenFormPage";
import { StepFormPage } from "./StepFormPage";
import { WholeFormPage } from "./WholeFormPage";

const sendWebsiteForm = vi.hoisted(() => vi.fn());
const shop = vi.hoisted(() => ({ query: "", env: "dev" }));
vi.mock("@/features/website-forms/api/websiteForm.service", async (orig) => ({
  ...(await orig<typeof import("@/features/website-forms/api/websiteForm.service")>()),
  sendWebsiteForm,
}));
vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({ usePolicyLinks: () => ({}) }));
vi.mock("@/lib/config/runtime", async (orig) => ({
  ...(await orig<typeof import("@/lib/config/runtime")>()),
  appEnv: () => shop.env,
}));
vi.mock("next/navigation", async (orig) => ({
  ...(await orig<typeof import("next/navigation")>()),
  usePathname: () => "/join-our-team",
  useSearchParams: () => new URLSearchParams(shop.query),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), refresh: vi.fn() }),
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
  small: [],
  others: null,
};

beforeEach(() => {
  sessionStorage.clear();
  sendWebsiteForm.mockReset().mockResolvedValue({ reference: "JOB-ABC234" });
  shop.query = "";
  shop.env = "dev";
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

describe.each([
  ["folding", FoldingFormPage],
  ["steps", StepFormPage],
])("the %s form page", (_name, Page) => {
  it("asks part by part with dropdowns and sends the answers", async () => {
    render(<Page {...page} />);
    press(/^Continue/);
    expect(screen.getByRole("combobox", { name: /Team/ }).getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement?.id).toBe("form-team");
    choose();
    press(/^Continue/);
    email();
    press(/^Review my answers/i);
    press(/^Send application/i);
    expect(sendWebsiteForm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
    press(/^Send application/i);
    expect(await screen.findByText("JOB-ABC234")).toBeTruthy();
    expect(sendWebsiteForm.mock.calls[0][0].answers).toEqual(sent);
  });

  it("opens an answered part again and comes back to the last one", () => {
    render(<Page {...page} />);
    choose();
    press(/^Continue/);
    email();
    press(/^Review my answers/i);
    press(/Edit choose your team/i);
    expect(screen.getByRole("combobox", { name: /Team/ }).textContent).toContain("Retail stores");
    press(/^Back to review/i);
    expect(screen.getByRole("checkbox", { name: /I agree/ })).toBeTruthy();
  });
});

describe("the whole form on one page", () => {
  it("checks everything at once, goes to the first open question, then sends", async () => {
    render(<WholeFormPage {...page} />);
    press(/^Send application/i);
    expect(screen.getByRole("alert").textContent).toMatch(/3 answers need/i);
    expect(document.activeElement?.id).toBe("form-team");
    choose();
    email();
    fireEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
    press(/^Send application/i);
    expect(await screen.findByText("JOB-ABC234")).toBeTruthy();
    expect(sendWebsiteForm.mock.calls[0][0].answers).toEqual(sent);
  });
});

describe.each([
  ["cards", OpenCardsFormPage, /3 answers need .*: Team, Email address, Before you send/i, "Please answer this question."],
  ["one card", OneCardFormPage, /^3 answers missing$/, "Required"],
])("the open form page (%s)", (_name, Page, missing, required) => {
  it("has no steps: one button says what is missing, goes there, then sends", async () => {
    render(<Page {...page} />);
    expect(screen.queryByRole("button", { name: /^Continue|review/i })).toBeNull();
    press(/^Send application/i);
    expect(screen.getByRole("alert").textContent).toMatch(missing);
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
    render(<Page {...page} />);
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
    expect(screen.getByText(required)).toBeTruthy();
  });
});

it("ticks a card once its answers are complete", () => {
  render(<OpenCardsFormPage {...page} />);
  expect(screen.queryByRole("heading", { name: /Choose your team, done/ })).toBeNull();
  choose();
  expect(screen.getByRole("heading", { name: /Choose your team, done/ })).toBeTruthy();
});

describe("the one card's few words", () => {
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

describe("the preview switch", () => {
  const show = () => render(<FormPageOptions {...page} current={<p>the page as it is</p>} />);

  it("shows a design only when asked for", () => {
    show();
    expect(screen.getByText("the page as it is")).toBeTruthy();
    cleanup();
    shop.query = "option=3";
    show();
    expect(screen.queryByText("the page as it is")).toBeNull();
  });

  it("does nothing in the shop", () => {
    shop.query = "option=3";
    shop.env = "production";
    show();
    expect(screen.getByText("the page as it is")).toBeTruthy();
  });
});
