import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CheckoutQuestion } from "../../types/checkout";
import { COUNTRY_OPTIONS_EN } from "../../testing/countryQuestionOptions.fixture";
import { CheckoutQuestions } from "./CheckoutQuestions";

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
  { key: "gift", type: "CHECKBOX", label: "This is a gift", help: "We leave the prices out.", required: true },
];

describe("CheckoutQuestions", () => {
  it("renders nothing when the market asks nothing", () => {
    const { container } = render(<CheckoutQuestions questions={[]} answers={{}} onAnswer={vi.fn()} />);
    expect(container.innerHTML).toBe("");
  });

  it("shows each question type with the backend's labels, options and hints", () => {
    render(<CheckoutQuestions questions={QUESTIONS} answers={{ nationality: "IN" }} onAnswer={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "A few more details" })).toBeTruthy();
    // The site's dropdown (U113): named by the question, required, showing the answer.
    const select = screen.getByRole("combobox", { name: "Nationality" });
    expect(select).toHaveAttribute("aria-required", "true");
    expect(select).toHaveTextContent("Indian");
    const help = document.getElementById(select.getAttribute("aria-describedby") ?? "");
    expect(help?.textContent).toBe("As on your passport.");
    fireEvent.click(select);
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Emirati", "Indian"]);
    expect(screen.getByRole("option", { name: "Indian" })).toHaveAttribute("aria-selected", "true");
    // The form post and the browser's validation still read a native field.
    const native = document.querySelector<HTMLSelectElement>('select[name="question-nationality"]');
    expect(native?.required).toBe(true);
    expect(native?.value).toBe("IN");
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });

    const birthday = screen.getByLabelText(/Birthday/) as HTMLInputElement;
    expect(birthday.type).toBe("date");
    expect(birthday.required).toBe(false);

    const nickname = screen.getByRole("textbox", { name: /Nickname/ }) as HTMLInputElement;
    expect(nickname.maxLength).toBe(200);
    expect(nickname.required).toBe(false);

    const gift = screen.getByRole("checkbox", { name: /This is a gift/ }) as HTMLInputElement;
    expect(gift.required).toBe(true);
    expect(gift.checked).toBe(false);
    expect(document.getElementById(gift.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      "We leave the prices out.",
    );
  });

  it("marks only the optional questions as optional", () => {
    render(<CheckoutQuestions questions={QUESTIONS} answers={{}} onAnswer={vi.fn()} />);
    expect(screen.getByLabelText(/Birthday/).closest("label")?.textContent).toContain("(optional)");
    expect(screen.getByLabelText(/Nickname/).closest("label")?.textContent).toContain("(optional)");
    expect(screen.getByRole("combobox", { name: "Nationality" }).closest("div.col-span-full")?.textContent).not.toContain(
      "(optional)",
    );
    expect(screen.getByRole("checkbox").closest("label")?.textContent).not.toContain("(optional)");
  });

  it("reports each answer by question key", () => {
    const onAnswer = vi.fn();
    render(<CheckoutQuestions questions={QUESTIONS} answers={{}} onAnswer={onAnswer} />);

    fireEvent.click(screen.getByRole("combobox", { name: "Nationality" }));
    fireEvent.click(screen.getByRole("option", { name: "Emirati" }));
    fireEvent.change(screen.getByLabelText(/Birthday/), { target: { value: "1990-04-02" } });
    fireEvent.change(screen.getByRole("textbox", { name: /Nickname/ }), { target: { value: "Sam" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /This is a gift/ }));

    expect(onAnswer.mock.calls).toEqual([
      ["nationality", "AE"],
      ["birthday", "1990-04-02"],
      ["nickname", "Sam"],
      ["gift", "true"],
    ]);
  });

  it("unticking a box answers false", () => {
    const onAnswer = vi.fn();
    render(<CheckoutQuestions questions={QUESTIONS} answers={{ gift: "true" }} onAnswer={onAnswer} />);
    fireEvent.click(screen.getByRole("checkbox", { name: /This is a gift/ }));
    expect(onAnswer).toHaveBeenCalledWith("gift", "false");
  });

  it("asks a country question with the searchable country list and answers with the code (UAE-G657)", () => {
    const onAnswer = vi.fn();
    const country: CheckoutQuestion = {
      key: "nationality",
      type: "COUNTRY",
      label: "Nationality",
      help: null,
      required: true,
      options: [
        { value: "AE", label: "United Arab Emirates" },
        { value: "IN", label: "India" },
        { value: "PK", label: "Pakistan" },
      ],
    };
    render(<CheckoutQuestions questions={[country]} answers={{}} onAnswer={onAnswer} />);
    const trigger = screen.getByRole("combobox", { name: /Nationality/ });
    expect(trigger).toHaveTextContent("Choose a country");
    fireEvent.click(trigger);
    const search = screen.getByRole("combobox", { name: "Search" });
    fireEvent.change(search, { target: { value: "pak" } });
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Pakistan"]);
    // The code finds a country too.
    fireEvent.change(search, { target: { value: "AE" } });
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["United Arab Emirates"]);
    fireEvent.keyDown(search, { key: "Enter" });
    expect(onAnswer).toHaveBeenCalledWith("nationality", "AE");
    const native = document.querySelector<HTMLSelectElement>('select[name="question-nationality"]');
    expect(native?.required).toBe(true);
  });

  describe("country search (UAE-G671)", () => {
    const nationality: CheckoutQuestion = {
      key: "nationality",
      type: "COUNTRY",
      label: "Nationality",
      help: null,
      required: true,
      options: COUNTRY_OPTIONS_EN,
    };
    const search = (text: string) => {
      fireEvent.change(screen.getByRole("combobox", { name: "Search" }), { target: { value: text } });
      return screen.getAllByRole("option").map((o) => o.textContent);
    };

    it("finds a country by what shoppers type: nationality, short form, code, Arabic", () => {
      render(<CheckoutQuestions questions={[nationality]} answers={{}} onAnswer={vi.fn()} />);
      fireEvent.click(screen.getByRole("combobox", { name: /Nationality/ }));
      expect(search("indian")[0]).toBe("India");
      expect(search("uk")[0]).toBe("United Kingdom");
      expect(search("uk")).toContain("Ukraine");
      expect(search("UAE")[0]).toBe("United Arab Emirates");
      expect(search("emirati")[0]).toBe("United Arab Emirates");
      expect(search("ksa")[0]).toBe("Saudi Arabia");
      expect(search("pakistani")[0]).toBe("Pakistan");
      expect(search("british")[0]).toBe("United Kingdom");
      expect(search("omani")[0]).toBe("Oman");
      expect(search("هندي")[0]).toBe("India");
      expect(search("pakistni")).toEqual(["Pakistan"]);
    });

    it("chooses the best match with Enter and answers with its code", () => {
      const onAnswer = vi.fn();
      render(<CheckoutQuestions questions={[nationality]} answers={{}} onAnswer={onAnswer} />);
      fireEvent.click(screen.getByRole("combobox", { name: /Nationality/ }));
      search("uk");
      fireEvent.keyDown(screen.getByRole("combobox", { name: "Search" }), { key: "Enter" });
      expect(onAnswer).toHaveBeenCalledWith("nationality", "GB");
    });

    it("lists the suggested countries first under their own heading", () => {
      render(<CheckoutQuestions questions={[nationality]} answers={{}} onAnswer={vi.fn()} />);
      fireEvent.click(screen.getByRole("combobox", { name: /Nationality/ }));
      const rows = Array.from(screen.getByRole("listbox").children).map((row) => row.textContent);
      expect(rows.slice(0, 9)).toEqual([
        "Suggested",
        "United Arab Emirates",
        "India",
        "Pakistan",
        "Saudi Arabia",
        "United Kingdom",
        "Egypt",
        "Philippines",
        "All countries",
      ]);
      // The headings are not choices.
      expect(screen.getAllByRole("option")).toHaveLength(COUNTRY_OPTIONS_EN.length);
    });
  });
});
