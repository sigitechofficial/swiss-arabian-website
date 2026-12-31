import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SapilLoginForm, SapilRegisterForm } from "@/brands/sapil/pages/auth/SapilAuthForms";
import { SiteIntegrationsProvider } from "@/lib/site/SiteIntegrationsProvider";
import { ALL_SIGN_IN_WAYS, SITE_INTEGRATIONS_OFF, type SignInWays } from "@/lib/site/siteIntegrations.types";
import { useUiStore } from "@/stores/useUiStore";
import { LoginPageView } from "./LoginPageView";
import { RegisterPageView } from "./RegisterPageView";

const api = vi.hoisted(() => ({ registerCustomer: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/login",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/brands/sapil/i18n/SapilCopy", async (load) => ({ ...(await load<object>()), useSapilCopy: () => (key: string) => key }));
vi.mock("@/features/promotions/hooks/usePendingCouponCode", () => ({ usePendingCouponCode: () => null }));
vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({ usePolicyLinks: () => ({}) }));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: "UAE", catalogContext: { countryCode: "AE" }, regionOptions: [] }) }));
vi.mock("@/features/markets/hooks/useDestinationCountries", () => ({ useDestinationCountries: () => ({ destinations: ["AE"], startCountry: "AE" }) }));
vi.mock("./AuthShell", () => ({ AuthShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("./AuthTermsNotice", () => ({ AuthTermsNotice: () => null }));
vi.mock("../api/auth.service", async (load) => ({ ...(await load<object>()), registerCustomer: api.registerCustomer }));

function show(page: React.ReactNode, off: Array<keyof SignInWays>) {
  const signInWays = { ...ALL_SIGN_IN_WAYS, ...Object.fromEntries(off.map((way) => [way, false])) };
  return render(
    <SiteIntegrationsProvider value={{ ...SITE_INTEGRATIONS_OFF, accountVerification: true, signInWays }}>{page}</SiteIntegrationsProvider>,
  );
}
const password = () => document.querySelector("#password");
const tabs = () => screen.queryAllByRole("radio").length;

beforeEach(() => {
  api.registerCustomer.mockReset().mockRejectedValue(new Error("stop here"));
  useUiStore.setState({ catalogContext: { zoneCode: "URD1" } as never, selectedMarketId: "URD1" } as never);
});
afterEach(cleanup);

describe.each([
  ["Swiss Arabian", <LoginPageView key="l" />, <RegisterPageView key="r" />, "auth.login.codeInstead", "auth.login.onlyPhone", "auth.login.withEmail", "auth.login.passwordInstead"],
  ["Sapil", <SapilLoginForm key="l" />, <SapilRegisterForm key="r" />, "account.loginCodeInstead", "account.loginOnlyPhone", "account.loginWithEmail", "account.loginPasswordInstead"],
])("%s follows Settings → Customer accounts", (_brand, login, register, codeInstead, onlyPhone, withEmail, passwordInstead) => {
  it("nothing changed: both contacts, a password and the code link; no extra link", () => {
    show(login, []);
    expect(tabs()).toBe(2);
    expect(password()).not.toBeNull();
    expect(screen.getByText(codeInstead)).toBeInTheDocument();
    expect(screen.queryByText(onlyPhone)).toBeNull();
  });

  it("email only: no tabs, and a customer with only a mobile finds the way in and back", () => {
    show(login, ["phonePassword", "phoneCode"]);
    expect(tabs()).toBe(0);
    expect(document.querySelector("input[type=email]")).not.toBeNull();
    fireEvent.click(screen.getByText(onlyPhone));
    expect(document.querySelector("input[type=email]")).toBeNull();
    expect(document.querySelector("#identifier")).not.toBeNull();
    fireEvent.click(screen.getByText(withEmail));
    expect(document.querySelector("input[type=email]")).not.toBeNull();
  });

  it("codes only: the page opens on the code form and offers no password", () => {
    show(login, ["emailPassword", "phonePassword"]);
    expect(password()).toBeNull();
    expect(document.querySelector("#code-identifier")).not.toBeNull();
    expect(screen.queryByText(passwordInstead)).toBeNull();
    // A new customer still finds the way to an account.
    expect(document.querySelector('a[href*="/register"]')).not.toBeNull();
  });

  it("a password for the email only: the Phone tab opens the code form, the Email tab the password", () => {
    show(login, ["phonePassword"]);
    expect(password()).not.toBeNull();
    fireEvent.click(screen.getAllByRole("radio")[1]);
    expect(password()).toBeNull();
    fireEvent.click(screen.getAllByRole("radio")[0]);
    expect(password()).not.toBeNull();
  });

  it("sign-up with codes only asks for no password and sends none", async () => {
    const { container } = show(register, ["emailPassword", "phonePassword"]);
    expect(password()).toBeNull();
    fireEvent.change(container.querySelector("#firstName")!, { target: { value: "Ann" } });
    fireEvent.change(container.querySelector("#email")!, { target: { value: "ann@example.test" } });
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(api.registerCustomer).toHaveBeenCalled());
    expect(api.registerCustomer.mock.calls[0][0]).not.toHaveProperty("password");
  });

  it("sign-up with a password still needs eight characters", async () => {
    const { container } = show(register, []);
    fireEvent.change(container.querySelector("#firstName")!, { target: { value: "Ann" } });
    fireEvent.change(container.querySelector("#email")!, { target: { value: "ann@example.test" } });
    fireEvent.change(container.querySelector("#password")!, { target: { value: "short" } });
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(container.querySelector("#password")).toHaveAttribute("aria-invalid", "true"));
    expect(api.registerCustomer).not.toHaveBeenCalled();
  });
});

describe.each([
  ["Swiss Arabian", <RegisterPageView key="r" />],
  ["Sapil", <SapilRegisterForm key="r" />],
])("%s sign-up: the WhatsApp marketing box (ST-53)", (_brand, register) => {
  const page = (whatsappMarketing: typeof SITE_INTEGRATIONS_OFF.whatsappMarketing) => {
    render(
      <SiteIntegrationsProvider value={{ ...SITE_INTEGRATIONS_OFF, accountVerification: true, whatsappMarketing }}>{register}</SiteIntegrationsProvider>,
    );
    fireEvent.click(screen.getAllByRole("radio")[1]);
    fireEvent.change(document.querySelector("#mobile")!, { target: { value: "501234567" } });
  };
  const box = () => document.querySelector<HTMLInputElement>("#whatsappConsent");

  it("is not there while the market does not ask", () => {
    page(null);
    expect(box()).toBeNull();
  });

  it("shows the backend's sentence with the number, not ticked", async () => {
    page({ wordingVersion: "1", texts: { en: "News to {phone}." } });
    expect(await screen.findByText("News to +971501234567.")).toBeInTheDocument();
    expect(box()).not.toBeChecked();
    fireEvent.click(box()!);
    expect(box()).toBeChecked();
  });
});
