import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  capture: null as null | ((url: string) => void),
  settle: { success: false, status: "DECLINED" },
  settleNever: false,
  abandoned: [] as string[],
}));

vi.mock("@/hooks/useHydrated", () => ({ useHydrated: () => true }));
vi.mock("../api/orders.service", () => ({
  pollUntilPaymentSettles: vi.fn(() => (state.settleNever ? new Promise(() => undefined) : Promise.resolve(state.settle))),
  abandonPaymentStep: vi.fn(async (orderId: string) => {
    state.abandoned.push(orderId);
    return { orderId, outcome: "RECORDED" };
  }),
}));
vi.mock("../utils/paymobThreeDs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/paymobThreeDs")>()),
  installPaymobThreeDsCapture: (callback: (url: string) => void) => {
    state.capture = callback;
    return () => undefined;
  },
  finishPaidCheckout: vi.fn(),
}));

import {
  paymobThreeDsErrorText,
  usePaymobThreeDsModal,
  type PaymobThreeDsModalProps,
} from "./PaymobThreeDsModal";

function BrandModal({ src }: PaymobThreeDsModalProps) {
  return <div data-testid="brand-modal">{src}</div>;
}

function Harness({ custom = false }: { custom?: boolean }) {
  const threeDs = usePaymobThreeDsModal("order-1", custom ? { Modal: BrandModal } : undefined);
  return (
    <div>
      <p data-testid="code">{threeDs.challengeErrorCode ?? ""}</p>
      <p data-testid="text">{threeDs.challengeError ?? ""}</p>
      {threeDs.overlay}
    </div>
  );
}

beforeEach(() => {
  state.capture = null;
  state.settle = { success: false, status: "DECLINED" };
  state.settleNever = false;
  state.abandoned = [];
});

describe("usePaymobThreeDsModal", () => {
  it("draws Swiss Arabian's overlay by default and words a decline in its sentence", async () => {
    render(<Harness />);
    act(() => state.capture?.("https://acs.example.test/3ds"));
    expect(screen.getByRole("dialog").textContent).toMatch(/Confirming your payment/);
    await waitFor(() => expect(screen.getByTestId("code").textContent).toBe("declined"));
    expect(screen.getByTestId("text").textContent).toBe("Your card was declined. Please try another card.");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("uses a brand's own overlay and gives the error as a code", async () => {
    state.settle = { success: false, status: "FAILED" };
    render(<Harness custom />);
    act(() => state.capture?.("https://acs.example.test/3ds"));
    expect(screen.getByTestId("brand-modal").textContent).toBe("https://acs.example.test/3ds");
    expect(screen.queryByText(/Confirming your payment/)).toBeNull();
    await waitFor(() => expect(screen.getByTestId("code").textContent).toBe("unconfirmed"));
  });

  it("lets the shopper cancel the bank's step: the payment is abandoned on the server, then they can pay again (DECISIONS #9)", async () => {
    state.settleNever = true;
    render(<Harness />);
    act(() => state.capture?.("https://acs.example.test/3ds"));
    fireEvent.click(screen.getByRole("button", { name: "Cancel payment" }));
    await waitFor(() => expect(screen.getByTestId("code").textContent).toBe("cancelled"));
    expect(state.abandoned).toEqual(["order-1"]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes when the bank's step ends on another of our addresses with a refusal", async () => {
    state.settleNever = true;
    render(<Harness />);
    act(() => state.capture?.("https://acs.example.test/3ds"));
    const frame = screen.getByRole("dialog").querySelector("iframe")!;
    const refusal = { data: { type: "sa-payment-return-failed" }, origin: "https://other-shop.example.test" };
    // From anywhere but the bank's frame it is ignored.
    act(() => void window.dispatchEvent(new MessageEvent("message", { ...refusal, source: window })));
    expect(screen.queryByRole("dialog")).not.toBeNull();
    act(() => void window.dispatchEvent(new MessageEvent("message", { ...refusal, source: frame.contentWindow })));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("code").textContent).toBe("cancelled");
  });

  it("keeps Swiss Arabian's sentences", () => {
    expect(paymobThreeDsErrorText("cancelled")).toBe("Payment was cancelled. You can try again with the same card.");
    expect(paymobThreeDsErrorText("unconfirmed")).toMatch(/^We couldn’t confirm your payment/);
  });
});
