import { formatMoney } from "@/lib/format/money";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadSapilMessages } from "../../i18n/load";
import { SapilCopyProvider } from "../../i18n/SapilCopy";

const state = vi.hoisted(() => ({
  paymobFailed: false,
  threeDsCode: null as null | "cancelled" | "declined" | "unconfirmed",
  modalOpts: [] as unknown[],
  confirm: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/checkout",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/features/checkout/hooks/useInlinePaymobCard", () => ({
  useInlinePaymobCard: () => ({ failed: state.paymobFailed, ready: false, retry: () => undefined }),
  submitCheckoutForm: vi.fn(),
}));
vi.mock("@stripe/react-stripe-js/checkout", () => ({
  CheckoutElementsProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PaymentElement: () => <div data-testid="stripe-element" />,
  ExpressCheckoutElement: () => <div data-testid="stripe-express" />,
  useCheckoutElements: () => ({ type: "loading" }),
}));
vi.mock("@/lib/stripe/getStripe", () => ({ getStripe: () => null }));
vi.mock("@/features/checkout/hooks/useStripeCardPayment", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/checkout/hooks/useStripeCardPayment")>()),
  useStripeCardPayment: () => ({
    sessionError: null,
    ready: true,
    loadFailed: false,
    onReady: () => undefined,
    onLoadError: () => undefined,
    phase: "idle",
    error: { code: "needs_phone" },
    canPay: true,
    confirm: state.confirm,
  }),
}));
vi.mock("@/features/checkout/components/PaymobThreeDsModal", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/checkout/components/PaymobThreeDsModal")>()),
  usePaymobThreeDsModal: (_orderId: string, opts: unknown) => {
    state.modalOpts.push(opts);
    return { challengeErrorCode: state.threeDsCode, challengeError: "SWISS ARABIAN SENTENCE", overlay: null };
  },
}));

import { SapilInlinePayment, SapilTabbyCard } from "./SapilInlinePayment";
import { SapilThreeDsModal } from "./paymentParts";

async function renderIn(locale: "en" | "ar", ui: React.ReactNode) {
  const messages = await loadSapilMessages(locale);
  return render(<SapilCopyProvider messages={messages}>{ui}</SapilCopyProvider>);
}

const paymob = { provider: "paymob" as const, orderId: "o-1", clientSecret: "cs_test", publicKey: "pk_test" };

beforeEach(() => {
  state.paymobFailed = false;
  state.threeDsCode = null;
  state.modalOpts = [];
});

describe("Sapil inline payment", () => {
  it("Paymob card: Sapil's 3-D Secure overlay, Sapil wording, no Swiss Arabian sentence", async () => {
    state.threeDsCode = "declined";
    state.paymobFailed = true;
    await renderIn("en", <SapilInlinePayment session={paymob} />);
    expect(state.modalOpts[0]).toEqual({ Modal: SapilThreeDsModal });
    const alerts = screen.getAllByRole("alert").map((n) => n.textContent);
    expect(alerts).toContain("Your card was declined. Please try another card.");
    expect(alerts.some((a) => a?.startsWith("The card form didn’t load"))).toBe(true);
    expect(document.body.textContent).not.toMatch(/SWISS ARABIAN SENTENCE|Save this card/);
    expect(screen.queryByText(/Card details go straight to the payment provider/)).toBeNull();
    expect(document.body.textContent).not.toMatch(/Paymob/);
    expect(document.getElementById("paymob-elements-inline")).not.toBeNull();
  });

  it("Paymob card on its way: no second secure line (the payment step says it), never the provider's name (D201)", async () => {
    await renderIn("en", <SapilInlinePayment session={paymob} />);
    // Owner, 2026-12-19: the step's "All transactions are secure and encrypted." is enough.
    expect(screen.queryByText(/Card details go straight to the payment provider/)).toBeNull();
    expect(document.body.textContent).not.toMatch(/Paymob/);
  });

  it("Paymob card in Arabic", async () => {
    state.threeDsCode = "cancelled";
    await renderIn("ar", <SapilInlinePayment session={paymob} />);
    expect(screen.getByRole("alert").textContent).toBe(
      "أُلغي التحقق من البطاقة. يمكنك المحاولة مرة أخرى بالبطاقة نفسها.",
    );
    expect(screen.queryByText(/تذهب بيانات البطاقة مباشرة/)).toBeNull();
    expect(document.body.textContent).not.toMatch(/Paymob/);
  });

  it("Stripe card: v9 Pay button with the amount, inline wording for a missing phone", async () => {
    await renderIn("en", (
      <SapilInlinePayment
        session={{ provider: "stripe", orderId: "", clientSecret: "cs_test", publishableKey: "pk_test" }}
        payLabel="Pay AED 30"
      />
    ));
    expect(screen.getByTestId("stripe-element")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("Add your phone number in the delivery details, then tap Pay again.");
    fireEvent.click(screen.getByRole("button", { name: "Pay AED 30" }));
    expect(state.confirm).toHaveBeenCalledWith("");
    expect(document.body.textContent).not.toMatch(/Pay now|Secured by Stripe —/);
  });

  it("C120: while Stripe decides on Apple Pay, its black button's shape and a spinner show", async () => {
    await renderIn(
      "en",
      <SapilInlinePayment
        session={{ provider: "stripe", orderId: "o-1", clientSecret: "x", publishableKey: "pk_test_x" }}
        surface="apple_pay"
      />,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Loading Apple Pay…");
    expect(status.querySelector("[data-payment-loading]") ?? status).toHaveAttribute("data-payment-loading", "apple_pay");
    expect((status.querySelector("[style]") as HTMLElement).style.height).toBe("50px");
    // The wallet's own note waits until Stripe has answered.
    expect(document.body.textContent).not.toMatch(/isn.t available/);
  });

  it("a session without keys shows Sapil's loading line", async () => {
    await renderIn("en", <SapilInlinePayment session={{ provider: "stripe", orderId: "o-1", clientSecret: "x" }} />);
    expect(screen.getByRole("status").textContent).toBe("Loading secure payment…");
  });
});

describe("SapilTabbyCard", () => {
  it("shows Tabby's standard wording when the market has no snippet settings", async () => {
    await renderIn("en", <SapilTabbyCard config={null} total={200} currency="AED" lang="en" />);
    expect(document.body.textContent).toContain(`4 payments of ${formatMoney(50.75, "AED")}/mo or up to 12 months.`);
  });

  it("keeps Tabby's Arabic wording, right to left", async () => {
    await renderIn("ar", <SapilTabbyCard config={null} total={200} currency="AED" lang="ar" />);
    const line = screen.getByText((text) => text.includes(`4 دفعات بقيمة ${formatMoney(50.75, "AED")}`));
    expect(line.closest("[dir]")?.getAttribute("dir")).toBe("rtl");
  });
});

describe("SapilThreeDsModal", () => {
  it("opens the bank's page in a Sapil dialog with translated titles", async () => {
    HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    const frameRef = { current: null };
    await renderIn("ar", <SapilThreeDsModal src="https://acs.example.test/3ds" frameRef={frameRef} onFrameLoad={() => undefined} onCancel={() => undefined} cancelling={false} />);
    expect(screen.getByRole("heading").textContent).toBe("جارٍ تأكيد الدفع");
    expect(screen.getByTitle("التحقق من البطاقة لدى مصرفك").getAttribute("src")).toBe("https://acs.example.test/3ds");
    expect(document.documentElement.style.overflow).toBe("hidden");
  });
});
