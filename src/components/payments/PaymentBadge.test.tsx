import { existsSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PaymentBadge } from "./PaymentBadge";

afterEach(cleanup);

describe("PaymentBadge", () => {
  it.each(["VISA", "MASTERCARD", "AMEX", "JAYWAN", "MADA", "UNIONPAY", "APPLE_PAY", "GOOGLE_PAY", "TABBY", "TAMARA", "PAYPAL", "CASH"])(
    "%s has a picture that exists and a name",
    (code) => {
      render(<PaymentBadge code={code} cashLabel="Cash on delivery" />);
      const img = screen.getByRole("img");
      expect(img.getAttribute("alt")).toBeTruthy();
      expect(existsSync(`public${img.getAttribute("src")}`)).toBe(true);
    },
  );

  it("shows a scheme without a picture by its name, and says nothing twice when decorative", () => {
    render(<PaymentBadge code="OMANNET" name="OmanNet" />);
    expect(screen.getByText("OmanNet")).toBeInTheDocument();
    cleanup();
    // UAE-G1230: an older backend sends no name: the code's tidy label, never a name kept here.
    render(<PaymentBadge code="OMANNET" />);
    expect(screen.getByText("Omannet")).toBeInTheDocument();
    cleanup();
    render(<PaymentBadge code="VISA" decorative />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});
