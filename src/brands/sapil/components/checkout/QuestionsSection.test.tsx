import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CheckoutQuestion } from "@/features/checkout/types/checkout";
import { COUNTRY_OPTIONS_AR, COUNTRY_OPTIONS_EN } from "@/features/checkout/testing/countryQuestionOptions.fixture";
import { loadSapilMessages } from "../../i18n/load";
import { SapilCopyProvider } from "../../i18n/SapilCopy";
import { QuestionsSection, questionFieldId } from "./CheckoutSections";

vi.mock("next/navigation", () => ({
  usePathname: () => "/checkout",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

async function renderIn(locale: "en" | "ar", ui: React.ReactNode) {
  const messages = await loadSapilMessages(locale);
  return render(<SapilCopyProvider messages={messages}>{ui}</SapilCopyProvider>);
}

const QUESTIONS: CheckoutQuestion[] = [
  {
    key: "nationality",
    type: "SELECT",
    label: "Nationality",
    help: "As on your passport.",
    required: true,
    options: [
      { value: "AE", label: "Emirati" },
      { value: "IN", label: "Indian" },
    ],
  },
  { key: "birthday", type: "DATE", label: "Birthday", help: null, required: false },
  { key: "nickname", type: "TEXT", label: "Nickname", help: null, required: false },
  { key: "terms", type: "CHECKBOX", label: "I agree", help: null, required: true },
];

describe("Sapil QuestionsSection", () => {
  it("renders nothing when the market asks nothing", async () => {
    const { container } = await renderIn("en", (
      <QuestionsSection questions={[]} answers={{}} onAnswer={vi.fn()} errors={{}} />
    ));
    expect(container.innerHTML).toBe("");
  });

  it("shows every question type in Sapil's fields, optional ones marked", async () => {
    await renderIn("en", <QuestionsSection questions={QUESTIONS} answers={{ nationality: "AE" }} onAnswer={vi.fn()} errors={{}} />);

    expect(screen.getByRole("heading", { name: "A few more details" })).toBeTruthy();
    // The site's dropdown (U113) in Sapil's field: the field's label names it (its id), required, the answer shown.
    const select = screen.getByRole("combobox", { name: "Nationality" });
    expect(select.id).toBe(questionFieldId("nationality"));
    expect(select).toHaveAttribute("aria-required", "true");
    expect(select).toHaveTextContent("Emirati");
    const native = select.parentElement?.querySelector("select") as HTMLSelectElement;
    expect(native.required).toBe(true);
    expect(native.value).toBe("AE");
    expect(native.options[0]?.text).toBe("Choose an option");
    expect(document.getElementById(select.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      "As on your passport.",
    );

    const birthday = screen.getByLabelText(/Birthday/) as HTMLInputElement;
    expect(birthday.type).toBe("date");
    expect(screen.getByText("Birthday").textContent).toContain("(optional)");
    const nickname = screen.getByRole("textbox", { name: /Nickname/ }) as HTMLInputElement;
    expect(nickname.maxLength).toBe(200);
    expect((screen.getByRole("checkbox", { name: "I agree" }) as HTMLInputElement).required).toBe(true);
  });

  it("shows the inline error under a question and keeps its hint described", async () => {
    await renderIn("en", (
      <QuestionsSection
        questions={QUESTIONS}
        answers={{}}
        onAnswer={vi.fn()}
        errors={{ nationality: "Answer this question to continue.", terms: "Tick this box to continue." }}
      />
    ));
    const select = screen.getByRole("combobox", { name: "Nationality" });
    expect(select.getAttribute("aria-invalid")).toBe("true");
    const described = (select.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["As on your passport.", "Answer this question to continue."]);
    const terms = screen.getByRole("checkbox", { name: "I agree" });
    expect(terms.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(terms.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      "Tick this box to continue.",
    );
  });

  it("reports answers by question key", async () => {
    const onAnswer = vi.fn();
    await renderIn("en", <QuestionsSection questions={QUESTIONS} answers={{}} onAnswer={onAnswer} errors={{}} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Nationality" }));
    fireEvent.click(screen.getByRole("option", { name: "Indian" }));
    fireEvent.change(screen.getByLabelText(/Birthday/), { target: { value: "1990-04-02" } });
    fireEvent.change(screen.getByRole("textbox", { name: /Nickname/ }), { target: { value: "Sam" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "I agree" }));
    expect(onAnswer.mock.calls).toEqual([
      ["nationality", "IN"],
      ["birthday", "1990-04-02"],
      ["nickname", "Sam"],
      ["terms", "true"],
    ]);
  });

  it("reads its own wording through the language files (English until a translation arrives)", async () => {
    const ar = await loadSapilMessages("ar");
    await renderIn("ar", <QuestionsSection questions={QUESTIONS.slice(0, 1)} answers={{}} onAnswer={vi.fn()} errors={{}} />);
    // The question itself comes translated from the backend and is shown as given.
    expect(screen.getByRole("combobox", { name: "Nationality" })).toBeTruthy();
    expect(screen.getByRole("heading").textContent).toBe(ar["checkout.sectionQuestions"] ?? "A few more details");
  });

  it("asks a country question with the searchable country list (UAE-G657)", async () => {
    const onAnswer = vi.fn();
    const country: CheckoutQuestion = {
      key: "nationality",
      type: "COUNTRY",
      label: "Nationality",
      help: null,
      required: true,
      options: [
        { value: "IN", label: "India" },
        { value: "PK", label: "Pakistan" },
      ],
    };
    await renderIn("en", <QuestionsSection questions={[country]} answers={{}} onAnswer={onAnswer} errors={{}} />);
    const trigger = screen.getByRole("combobox", { name: "Nationality" });
    expect(trigger).toHaveTextContent("Choose a country");
    fireEvent.click(trigger);
    const search = screen.getAllByRole("combobox").find((el) => el.tagName === "INPUT");
    fireEvent.change(search!, { target: { value: "ind" } });
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["India"]);
    fireEvent.keyDown(search!, { key: "Enter" });
    expect(onAnswer).toHaveBeenCalledWith("nationality", "IN");
  });

  describe("country search (UAE-G671)", () => {
    const nationality = (options: CheckoutQuestion["options"]): CheckoutQuestion => ({
      key: "nationality",
      type: "COUNTRY",
      label: "Nationality",
      help: null,
      required: true,
      options,
    });
    const open = () => {
      fireEvent.click(screen.getByRole("combobox", { name: "Nationality" }));
      return screen.getAllByRole("combobox").find((el) => el.tagName === "INPUT")!;
    };
    const search = (input: HTMLElement, text: string) => {
      fireEvent.change(input, { target: { value: text } });
      return screen.getAllByRole("option").map((o) => o.textContent);
    };

    it("finds a country by code, nationality, short form and a close spelling", async () => {
      const onAnswer = vi.fn();
      await renderIn("en", <QuestionsSection questions={[nationality(COUNTRY_OPTIONS_EN)]} answers={{}} onAnswer={onAnswer} errors={{}} />);
      const input = open();
      expect(search(input, "AE")[0]).toBe("United Arab Emirates");
      expect(search(input, "Emirati")[0]).toBe("United Arab Emirates");
      expect(search(input, "indian")[0]).toBe("India");
      expect(search(input, "uk")[0]).toBe("United Kingdom");
      expect(search(input, "ksa")[0]).toBe("Saudi Arabia");
      expect(search(input, "pakistni")).toEqual(["Pakistan"]);
      fireEvent.keyDown(input, { key: "Enter" });
      expect(onAnswer).toHaveBeenCalledWith("nationality", "PK");
    });

    it("on the Arabic page, finds Arabic nationality words and English names", async () => {
      await renderIn("ar", <QuestionsSection questions={[nationality(COUNTRY_OPTIONS_AR)]} answers={{}} onAnswer={vi.fn()} errors={{}} />);
      const input = open();
      const india = COUNTRY_OPTIONS_AR.find((o) => o.value === "IN")!.label;
      const oman = COUNTRY_OPTIONS_AR.find((o) => o.value === "OM")!.label;
      expect(search(input, "هندي")[0]).toBe(india);
      expect(search(input, "india")[0]).toBe(india);
      expect(search(input, "سلطنة عمان")[0]).toBe(oman);
    });

    it("lists the suggested countries first under their own heading", async () => {
      await renderIn("en", <QuestionsSection questions={[nationality(COUNTRY_OPTIONS_EN)]} answers={{}} onAnswer={vi.fn()} errors={{}} />);
      open();
      const rows = Array.from(screen.getByRole("listbox").children).map((row) => row.textContent);
      expect(rows[0]).toBe("Suggested");
      expect(rows[1]).toBe("United Arab Emirates");
      expect(rows.indexOf("All countries")).toBe(8);
    });
  });
});
