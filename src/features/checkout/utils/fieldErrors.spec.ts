import { describe, expect, it } from "vitest";
import { createTranslator, loadMessages } from "@/lib/i18n/messages";
import { fieldControl, fieldLabel, formFieldProblems, problemText } from "./fieldErrors";

function form(html: string): HTMLFormElement {
  document.body.innerHTML = `<form novalidate>${html}</form>`;
  return document.querySelector("form")!;
}

describe("checkout field problems (UAE-G883)", () => {
  it("lists each failing field once, in order, with what is wrong", () => {
    const f = form(`
      <label><span>Email</span><input type="email" name="email" required value="not-an-email"></label>
      <label><span>Full name</span><input name="delName" required></label>
      <label><span>Address line 2</span><input name="delAddr2"></label>
      <input type="radio" name="pick" required><input type="radio" name="pick" required>
      <select name="delEmirate" required aria-hidden="true" class="sr-only"><option value=""></option><option>Dubai</option></select>
    `);
    expect(formFieldProblems(f)).toEqual([
      { name: "email", key: "formError.emailInvalidAddress" },
      { name: "delName", key: "formError.fullNameEnter" },
      { name: "pick", key: "formError.choose" },
      { name: "delEmirate", key: "formError.requiredNamed" },
    ]);
  });

  it("points a dropdown's problem at its visible button, and names fields as the shopper reads them", () => {
    const f = form(`
      <div><span id="lab">Emirate</span><button type="button" role="combobox" aria-labelledby="lab"></button>
      <select name="delEmirate" required aria-hidden="true"><option value=""></option></select></div>
      <label><span>City <span>Optional</span></span><input name="delCity" required></label>
      <input name="delPostal" aria-label="Postcode" required>
    `);
    expect(fieldControl(f, "delEmirate")?.getAttribute("role")).toBe("combobox");
    expect(fieldLabel(f, "delEmirate")).toBe("Emirate");
    expect(fieldLabel(f, "delCity")).toBe("City");
    expect(fieldLabel(f, "delPostal")).toBe("Postcode");
  });

  it("shows an example for a code with the wrong shape", async () => {
    const f = form(`<input name="delPostal" aria-label="Postal code" pattern="\\d{5}" placeholder="12345" value="123">`);
    const [problem] = formFieldProblems(f);
    const t = createTranslator("en", await loadMessages("en"));
    expect(problemText(f, problem!, t, () => true).text).toBe("Postal code isn’t valid. Example: 12345");
    expect(problemText(f, problem!, t, (key) => key !== "formError.invalidExample").text).toBe("Postal code isn’t valid");
  });

  it("says exactly what each field needs, never a catch-all", async () => {
    const t = createTranslator("en", await loadMessages("en"));
    const f = form(`
      <label><span>Email</span><input type="email" name="email" required></label>
      <label><span>Full name</span><input name="delName" required></label>
      <label><span>Address line 1</span><input name="delAddr1" required></label>
      <label><span>City</span><input name="delCity" required></label>
      <div><span id="lab">Emirate</span><button type="button" role="combobox" aria-labelledby="lab"></button>
      <select name="delEmirate" required aria-hidden="true"><option value=""></option></select></div>
      <label><span>Block</span><input name="delPart-block" required></label>
      <label><span>How did you hear about us?</span><input name="question-heard" required></label>
      <label><input type="checkbox" name="question-terms" required><span>I agree</span></label>
      <input name="delPhone" required aria-label="Phone" value="12">
    `);
    (f.elements.namedItem("delPhone") as HTMLInputElement).setCustomValidity("This isn’t a valid number.");
    expect(formFieldProblems(f).map((problem) => problemText(f, problem, t, () => true))).toEqual([
      { text: "Enter your email", namesField: true },
      { text: "Enter your full name", namesField: true },
      { text: "Address is required", namesField: true },
      { text: "City is required", namesField: true },
      { text: "Emirate is required", namesField: true },
      { text: "Block is required", namesField: true },
      { text: "Fill in this field", namesField: false },
      { text: "Tick this box to continue", namesField: false },
      { text: "This isn’t a valid number.", namesField: true },
    ]);
  });

  it("in Arabic the sentence agrees with the field, not with its name (796)", async () => {
    const t = createTranslator("ar", await loadMessages("ar"));
    const f = form(`<input name="delEmirate" required aria-label="الإمارة"><input name="delPart-building" required aria-label="المبنى"><input name="delPostal" pattern="[0-9]+" value="x" aria-label="الرمز البريدي">`);
    expect(formFieldProblems(f).map((problem) => problemText(f, problem, t, () => true).text)).toEqual([
      "هذا الحقل مطلوب: الإمارة",
      "هذا الحقل مطلوب: المبنى",
      "تحقّق من هذا الحقل: الرمز البريدي",
    ]);
  });

  it("never puts a translated field name inside a sentence still in English", async () => {
    const t = createTranslator("ar", await loadMessages("ar"));
    const f = form(`<label><span>المبنى</span><input name="delPart-building" required></label><input name="delCity" required aria-label="المدينة">`);
    const said = formFieldProblems(f).map((problem) => problemText(f, problem, t, (key) => key !== "formError.requiredNamed"));
    expect(said[0]?.text).not.toContain("المبنى");
    expect(said[0]?.namesField).toBe(false);
    expect(said[1]?.text).toBe("المدينة مطلوبة");
  });

  it("uses an empty dropdown's own prompt while the language has no sentence for it", async () => {
    const t = createTranslator("ar", await loadMessages("ar"));
    const f = form(`<div><span id="lab">الإمارة</span><button type="button" role="combobox" aria-labelledby="lab">اختر الإمارة</button>
      <select name="delEmirate" required aria-hidden="true"><option value=""></option></select></div>`);
    const said = formFieldProblems(f).map((problem) => problemText(f, problem, t, () => false));
    expect(said).toEqual([{ text: "اختر الإمارة", namesField: true }]);
  });
});
