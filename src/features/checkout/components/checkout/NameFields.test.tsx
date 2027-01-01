import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NameFields } from "./NameFields";

/** The form around the two boxes: shows the full name it holds, and can be given another one. */
function Form({ start = "" }: { start?: string }) {
  const [name, setName] = useState(start);
  return (
    <>
      <NameFields prefix="del" value={name} onChange={(event) => setName(event.target.value)} />
      <output>{name}</output>
      <button type="button" onClick={() => setName("Omar Said")}>Another address</button>
    </>
  );
}

function show(start?: string) {
  const { container } = render(<Form start={start} />);
  const first = container.querySelector<HTMLInputElement>('input[name="delFirstName"]')!;
  const last = container.querySelector<HTMLInputElement>('input[name="delLastName"]')!;
  const type = (input: HTMLInputElement, value: string) => fireEvent.change(input, { target: { value } });
  const fullName = () => container.querySelector("output")!.textContent;
  return { first, last, type, fullName };
}

describe("first and last name at checkout", () => {
  it("joins the two into the order's one full name, in any order of typing", () => {
    const { first, last, type, fullName } = show();
    type(last, "Al Nuaimi");
    expect([first.value, last.value, fullName()]).toEqual(["", "Al Nuaimi", "Al Nuaimi"]);
    type(first, "Mary ");
    expect(first.value).toBe("Mary ");
    type(first, "Mary Ann");
    expect([first.value, last.value, fullName()]).toEqual(["Mary Ann", "Al Nuaimi", "Mary Ann Al Nuaimi"]);
  });

  it("splits a name that is already known, and one that arrives later", () => {
    const { first, last, type, fullName } = show("Aisha Al Nuaimi");
    expect([first.value, last.value]).toEqual(["Aisha", "Al Nuaimi"]);
    type(last, "Khan");
    expect(fullName()).toBe("Aisha Khan");
    fireEvent.click(screen.getByRole("button", { name: "Another address" }));
    expect([first.value, last.value]).toEqual(["Omar", "Said"]);
  });

  it("asks for both: a one-word name, or only spaces, is not complete", () => {
    const { first, last, type } = show("Ali");
    expect([first.validity.valid, last.validity.valid]).toEqual([true, false]);
    type(last, "  ");
    expect(last.validity.valid).toBe(false);
    expect([first.autocomplete, last.autocomplete]).toEqual(["given-name", "family-name"]);
  });
});
