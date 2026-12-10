import { describe, expect, it } from "vitest";
import { fieldControl, fieldLabel, formFieldProblems } from "./fieldErrors";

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
      { name: "email", key: "formError.email" },
      { name: "delName", key: "formError.required" },
      { name: "pick", key: "formError.choose" },
      { name: "delEmirate", key: "formError.choose" },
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
});
