import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RadioCardGroup } from "./Forms";

/**
 * UAE-G1230: a Sapil choice is named by its title alone, as on Swiss Arabian; its description and
 * fee are its description. The label wraps them all, so they used to run into the name ("Credit or
 * debit card Visa, Mastercard…", "Standard delivery 1–3 working days ⃃15"). Its value (a method id,
 * "card@paymob") is never part of either: radios do not announce their value.
 */
describe("Sapil radio cards: accessible name and description", () => {
  it("payment: the title names it, the cards describe it", () => {
    render(
      <RadioCardGroup
        name="pay"
        aria-label="Payment"
        options={[
          {
            value: "card@paymob",
            title: "Credit or debit card",
            description: "Visa, Mastercard, American Express, Jaywan",
          },
          { value: "8bfde24c-0381-4047-b5e5-42669e47af94", title: "Test Payment (dev only)" },
        ]}
      />,
    );
    const card = screen.getByRole("radio", { name: "Credit or debit card" });
    expect(card).toHaveAccessibleDescription("Visa, Mastercard, American Express, Jaywan");
    const test = screen.getByRole("radio", { name: "Test Payment (dev only)" });
    expect(test).not.toHaveAttribute("aria-describedby");
  });

  it("delivery: the title names it, the time and fee describe it", () => {
    render(
      <RadioCardGroup
        name="ship"
        aria-label="Shipping method"
        options={[
          {
            value: "b708a027-971f-4e01-ba8c-6f514768cb34",
            title: "Standard delivery",
            description: "1–3 working days",
            fee: "AED 15",
          },
        ]}
      />,
    );
    const radio = screen.getByRole("radio", { name: "Standard delivery" });
    expect(radio).toHaveAccessibleDescription("1–3 working days AED 15");
  });

  it("two groups on one page keep their own ids", () => {
    render(
      <>
        <RadioCardGroup name="a" aria-label="A" options={[{ value: "x", title: "First", description: "One" }]} />
        <RadioCardGroup name="b" aria-label="B" options={[{ value: "x", title: "Second", description: "Two" }]} />
      </>,
    );
    expect(screen.getByRole("radio", { name: "First" })).toHaveAccessibleDescription("One");
    expect(screen.getByRole("radio", { name: "Second" })).toHaveAccessibleDescription("Two");
  });
});
