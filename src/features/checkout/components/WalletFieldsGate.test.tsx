import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CHECKOUT_FORM_ID, WalletFieldsCheckProvider } from "../context/WalletOrderPlacement";
import { WalletFieldsGate } from "./WalletFieldsGate";

/** Owner, 2026-12-21: Apple Pay opened, Face ID ran, and only then "Payment failed" for an empty Nationality. */
describe("WalletFieldsGate: the wallet waits for the checkout's fields", () => {
  afterEach(cleanup);

  function page(complete: boolean, check = vi.fn(() => false)) {
    render(
      <form id={CHECKOUT_FORM_ID}>
        <WalletFieldsCheckProvider value={{ isComplete: () => complete, check }}>
          <WalletFieldsGate label="Fill in your details above to pay with Apple Pay.">
            <button type="button">Apple Pay</button>
          </WalletFieldsGate>
        </WalletFieldsCheckProvider>
      </form>,
    );
    return check;
  }

  it("covers the wallet while a field is empty: a tap marks the fields, the wallet never opens", () => {
    const check = page(false);
    const cover = screen.getByRole("button", { name: "Fill in your details above to pay with Apple Pay." });
    fireEvent.click(cover);
    expect(check).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status").textContent).toBe("Fill in your details above to pay with Apple Pay.");
  });

  it("leaves the wallet alone once every field is filled", () => {
    page(true);
    expect(screen.queryByRole("button", { name: /Fill in your details/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Apple Pay" })).toBeTruthy();
  });

  it("covers nothing on a page that gives no field check", () => {
    render(
      <WalletFieldsGate label="Fill in your details above to pay with Apple Pay.">
        <button type="button">Apple Pay</button>
      </WalletFieldsGate>,
    );
    expect(screen.queryByRole("button", { name: /Fill in your details/ })).toBeNull();
  });
});
