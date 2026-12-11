import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AuthField, AuthPasswordField } from "./AuthFormControls";
import { AuthOtpField } from "./AuthOtpField";

describe("auth fields: visible focus and announced errors (UAE-G374)", () => {
  it("links the hint and error to the input and marks it invalid", () => {
    render(<AuthField id="email" label="Email" hint="We send a code" error="Enter a valid email" />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("We send a code Enter a valid email");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email");
  });

  it("draws a focus ring on the box around the input", () => {
    render(<AuthField id="email" label="Email" />);
    const box = screen.getByLabelText("Email").parentElement as HTMLElement;
    // The ring is drawn by the shared field-box style (globals.css, QA-74).
    expect(box.className).toMatch(/field-box/);
    expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-invalid");
  });

  it("does the same for the password field", () => {
    render(<AuthPasswordField id="pw" label="Password" error="Too short" />);
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Too short");
    expect((input.parentElement as HTMLElement).className).toMatch(/field-box/);
  });

  it("describes every code box by the code error", () => {
    render(<AuthOtpField value="" onChange={() => undefined} error="Wrong code" />);
    const boxes = screen.getAllByRole("textbox");
    for (const box of boxes) {
      expect(box).toHaveAttribute("aria-invalid", "true");
      expect(box).toHaveAccessibleDescription("Wrong code");
    }
    expect((boxes[0]!.parentElement as HTMLElement).className).toMatch(/focus-within:ring-2/);
  });
});
