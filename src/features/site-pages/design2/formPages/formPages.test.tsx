// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FormField, WebsiteForm } from "@/features/website-forms/types";
import { FoldingFormPage } from "./FoldingFormPage";
import { FormPageOptions } from "./FormPageOptions";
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
