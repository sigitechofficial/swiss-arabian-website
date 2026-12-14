import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WALLET_READY_LIMIT_MS, useWalletButton, walletButtonOptions } from "./useWalletButton";

describe("wallet button (Apple Pay / Google Pay through Stripe)", () => {
  it("never sets layout.overflow 'never' (Stripe's element then never sends ready)", () => {
    for (const wallet of ["apple_pay", "google_pay"] as const) {
      const options = walletButtonOptions(wallet, 48);
      expect(options.layout).toEqual({ maxColumns: 1, maxRows: 1 });
      expect(JSON.stringify(options)).not.toContain('"overflow"');
    }
  });

  it("allows only the chosen wallet, first in order", () => {
    expect(walletButtonOptions("apple_pay", 48)).toMatchObject({
      buttonHeight: 48,
      paymentMethodOrder: ["apple_pay"],
      paymentMethods: { applePay: "always", googlePay: "never", link: "never", paypal: "never", amazonPay: "never" },
    });
    expect(walletButtonOptions("google_pay", 50)).toMatchObject({
      buttonHeight: 50,
      paymentMethodOrder: ["google_pay"],
      paymentMethods: { applePay: "never", googlePay: "always" },
    });
  });

  describe("useWalletButton", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("is unknown until Stripe answers, then takes Stripe's answer for that wallet", () => {
      const { result } = renderHook(() => useWalletButton("apple_pay", 48));
      expect(result.current.walletReady).toBeNull();
      act(() => result.current.onReady({ availablePaymentMethods: { applePay: true, googlePay: false } as never }));
      expect(result.current.walletReady).toBe(true);
    });

    it("no answer within the limit counts as unavailable; a later answer still wins", () => {
      const { result } = renderHook(() => useWalletButton("google_pay", 48));
      act(() => vi.advanceTimersByTime(WALLET_READY_LIMIT_MS));
      expect(result.current.walletReady).toBe(false);
      act(() => result.current.onReady({ availablePaymentMethods: { applePay: false, googlePay: true } as never }));
      expect(result.current.walletReady).toBe(true);
    });

    it("Stripe answering 'not available' is unavailable", () => {
      const { result } = renderHook(() => useWalletButton("apple_pay", 48));
      act(() => result.current.onReady({ availablePaymentMethods: undefined }));
      expect(result.current.walletReady).toBe(false);
    });
  });

  it("every Express Checkout Element in the site takes its options from walletButtonOptions", () => {
    const root = join(__dirname, "..", "..", "..");
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
          if (name !== "node_modules") walk(path);
          continue;
        }
        if (!/\.tsx$/.test(name) || /\.test\.tsx$/.test(name)) continue;
        const source = readFileSync(path, "utf8");
        if (!source.includes("<ExpressCheckoutElement")) continue;
        if (/overflow:\s*["']never["']/.test(source) || !source.includes("useWalletButton(")) {
          offenders.push(path.slice(root.length + 1));
        }
      }
    };
    walk(root);
    expect(offenders).toEqual([]);
  });
});
