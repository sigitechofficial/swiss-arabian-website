import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SapilLoginForm, SapilRegisterForm } from "@/brands/sapil/pages/auth/SapilAuthForms";
import { ApiClientError } from "@/lib/api/apiError";
import { getAccessToken, setAccessToken } from "@/lib/auth/token";
import { SiteIntegrationsProvider } from "@/lib/site/SiteIntegrationsProvider";
import { ALL_SIGN_IN_WAYS, SITE_INTEGRATIONS_OFF, type SignInWays } from "@/lib/site/siteIntegrations.types";
import { useUiStore } from "@/stores/useUiStore";
import { isNewAccount } from "../utils/newAccountGreeting";
import { readSocialLinkToken } from "../utils/socialLinkToken";
import { NONCE_USE_WITHIN_MS, spendSignInNonce } from "../lib/signInNonce";
import { LoginPageView } from "./LoginPageView";
import { RegisterPageView } from "./RegisterPageView";

const api = vi.hoisted(() => ({ post: vi.fn(), push: vi.fn(), query: "", guestToken: null as string | null }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: api.push, replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/login",
  useSearchParams: () => new URLSearchParams(api.query),
}));
vi.mock("@/lib/api/apiClient", async (load) => ({ ...(await load<object>()), apiPost: (...args: unknown[]) => api.post(...args) }));
vi.mock("@/features/cart/utils/guestToken", async (load) => ({ ...(await load<object>()), readGuestToken: () => api.guestToken }));
vi.mock("@/lib/auth/sessionCache", async (load) => ({ ...(await load<object>()), refreshCustomerScopedCaches: vi.fn() }));
vi.mock("@/brands/sapil/i18n/SapilCopy", async (load) => ({ ...(await load<object>()), useSapilCopy: () => (key: string) => key }));
vi.mock("@/features/promotions/hooks/usePendingCouponCode", () => ({ usePendingCouponCode: () => null }));
vi.mock("@/features/site-pages/hooks/usePolicyLinks", () => ({ usePolicyLinks: () => ({}) }));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: "UAE", catalogContext: { countryCode: "AE" }, regionOptions: [] }) }));
vi.mock("@/features/markets/hooks/useDestinationCountries", () => ({ useDestinationCountries: () => ({ destinations: ["AE"], startCountry: "AE" }) }));
vi.mock("./AuthShell", () => ({ AuthShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("./AuthTermsNotice", () => ({ AuthTermsNotice: () => null }));

/** Stand-ins for the two providers' scripts: they draw a named button, as the real ones do. */
type GoogleConfig = { client_id: string; nonce: string; callback: (answer: { credential?: string }) => void };
let googleConfig: GoogleConfig;
let appleConfig: Record<string, string | boolean>;
const provided = {
  google: {
    accounts: {
      id: {
        initialize: (config: GoogleConfig) => {
          googleConfig = config;
        },
        renderButton: (parent: HTMLElement, options: { locale: string; text: string }) => {
          parent.innerHTML = `<div role="button" tabindex="0" data-locale="${options.locale}">Continue with Google</div>`;
        },
      },
    },
  },
  AppleID: {
    auth: {
      init: (config: Record<string, string | boolean>) => {
        appleConfig = config;
        document.getElementById("appleid-signin")!.innerHTML =
          '<div role="button" tabindex="0" aria-label="Continue with Apple"></div>';
      },
    },
  },
};
const scripts: string[] = [];
const append = HTMLHeadElement.prototype.append;

const ON = { google: { clientId: "made-up.apps.example" }, apple: { clientId: "test.made-up.web" } };
const customer = { id: "c-1", email: "ann@example.test", phoneE164: null, firstName: "Ann", lastName: null, fullName: "Ann", zoneId: null, isEmailVerified: true };
const signedIn = { status: "AUTHENTICATED", token: { accessToken: "made-up-access", tokenType: "Bearer", expiresIn: 60, sessionId: "s", refreshExpiresIn: 60 }, customer };

function show(page: React.ReactNode, signIn: { google: { clientId: string } | null; apple: { clientId: string } | null } = ON, off: Array<keyof SignInWays> = []) {
  const signInWays = { ...ALL_SIGN_IN_WAYS, ...Object.fromEntries(off.map((way) => [way, false])) };
  return render(
    <SiteIntegrationsProvider value={{ ...SITE_INTEGRATIONS_OFF, accountVerification: true, signInWays, signIn }}>{page}</SiteIntegrationsProvider>,
  );
}
const googleButton = () => screen.findByRole("button", { name: "Continue with Google" });
const appleButton = () => screen.findByRole("button", { name: "Continue with Apple" });
const signInCalls = () => api.post.mock.calls.filter(([path]) => /oauth\/(google|apple)$/.test(path as string));
const appleSays = (name: "Success" | "Failure", detail: object) =>
  act(async () => void document.dispatchEvent(new CustomEvent(`AppleIDSignInOn${name}`, { detail })));

let nonces = 0;
let answer: () => Promise<unknown>;
beforeEach(() => {
  nonces = 0;
  scripts.length = 0;
  answer = () => Promise.resolve(signedIn);
  sessionStorage.clear();
  api.query = "";
  api.guestToken = null;
  api.push.mockReset();
  api.post.mockReset().mockImplementation((path: string) =>
    path.endsWith("/nonce") ? Promise.resolve({ nonce: `nonce-${++nonces}`, expiresAt: "" }) : answer(),
  );
  spendSignInNonce();
  Object.assign(window, provided);
  HTMLHeadElement.prototype.append = function (...nodes) {
    for (const node of nodes) {
      if (node instanceof HTMLScriptElement) {
        scripts.push(node.src);
        queueMicrotask(() => node.onload?.(new Event("load")));
      } else append.call(this, node);
    }
  };
  useUiStore.setState({ catalogContext: { zoneCode: "URD1" } as never, selectedMarketId: "URD1" } as never);
});
afterEach(() => {
  cleanup();
  HTMLHeadElement.prototype.append = append;
  setAccessToken(null as never);
  vi.useRealTimers();
});

describe.each([
  ["Swiss Arabian sign-in", <LoginPageView key="a" />],
  ["Swiss Arabian sign-up", <RegisterPageView key="b" />],
  ["Sapil sign-in", <SapilLoginForm key="c" />],
  ["Sapil sign-up", <SapilRegisterForm key="d" />],
])("%s: Google and Apple", (_name, page) => {
  it("both off: no button, no line, no script and no call", async () => {
    show(page, { google: null, apple: null });
    await act(async () => undefined);
    expect(screen.queryByText("Or")).toBeNull();
    expect(document.querySelector(".loading-shape")).toBeNull();
    expect(scripts).toEqual([]);
    expect(api.post).not.toHaveBeenCalled();
  });

  it("one on: only that button, and only its script", async () => {
    show(page, { google: null, apple: ON.apple });
    await appleButton();
    expect(screen.queryByText("Continue with Google")).toBeNull();
    expect(screen.getByText("Or")).toBeInTheDocument();
    expect(scripts.filter((src) => src.includes("google"))).toEqual([]);
  });

  it("both on: two named buttons that share one single-use number", async () => {
    show(page);
    await googleButton();
    await appleButton();
    expect(googleConfig).toMatchObject({ client_id: ON.google.clientId, nonce: "nonce-1", ux_mode: "popup" });
    expect(appleConfig).toMatchObject({ clientId: ON.apple.clientId, nonce: "nonce-1", usePopup: true, scope: "name email", redirectURI: `${window.location.origin}/login` });
    expect(nonces).toBe(1);
  });

  it("Google signs in: the guest bag and the market go along, then the page they came from", async () => {
    api.query = "returnTo=%2Far%2Fcheckout";
    api.guestToken = "guest-1";
    show(page);
    await googleButton();
    await act(async () => googleConfig.callback({ credential: "google-token" }));
    expect(signInCalls()).toEqual([
      ["/storefront/auth/oauth/google", expect.objectContaining({ idToken: "google-token", guestToken: "guest-1", zoneCode: "URD1" }), { skipAuth: true }],
    ]);
    expect(getAccessToken()).toBe("made-up-access");
    expect(api.push).toHaveBeenCalledWith("/ar/checkout");
  });

  it("an unsafe return address is not followed", async () => {
    api.query = "returnTo=%2F%2Fevil.example";
    show(page);
    await googleButton();
    await act(async () => googleConfig.callback({ credential: "google-token" }));
    expect(api.push).toHaveBeenCalledWith("/account");
  });

  it("a second answer while the server works is ignored, and the buttons are out of reach", async () => {
    let finish: (value: unknown) => void = () => undefined;
    answer = () => new Promise((resolve) => (finish = resolve));
    show(page);
    const button = await googleButton();
    await act(async () => googleConfig.callback({ credential: "google-token" }));
    await act(async () => googleConfig.callback({ credential: "google-token" }));
    expect(signInCalls()).toHaveLength(1);
    expect(button.closest("[inert]")).not.toBeNull();
    expect(screen.getByText("Signing in…", { selector: "[role=status] *" })).toBeInTheDocument();
    await act(async () => finish(signedIn));
    expect(api.push).toHaveBeenCalledTimes(1);
  });

  it("an email Google did not verify goes on to the code step with that email", async () => {
    api.query = "returnTo=%2Fcart";
    answer = () => Promise.resolve({ status: "EMAIL_VERIFICATION_REQUIRED", provider: "GOOGLE", email: "ann+1@example.test", socialLinkToken: "made-up-link" });
    show(page);
    await googleButton();
    await act(async () => googleConfig.callback({ credential: "google-token" }));
    expect(api.push).toHaveBeenCalledWith("/verify?email=ann%2B1%40example.test&returnTo=%2Fcart");
    expect(getAccessToken()).toBeFalsy();
    // Waits for the code page in this tab, for this email only; never in the address.
    expect(readSocialLinkToken("ann+1@example.test")).toBe("made-up-link");
    expect(readSocialLinkToken("other@example.test")).toBeNull();
  });

  it.each([true, false])("a new account (%s) is welcomed as new, an old one is not", async (isNewCustomer) => {
    answer = () => Promise.resolve({ ...signedIn, isNewCustomer });
    show(page);
    await googleButton();
    await act(async () => googleConfig.callback({ credential: "google-token" }));
    expect(isNewAccount("c-1")).toBe(isNewCustomer);
  });

  it("Apple's name goes along when it tells one, only as short text", async () => {
    show(page);
    await appleButton();
    const authorization = { id_token: "apple-token", state: appleConfig.state };
    await appleSays("Success", { data: { authorization, user: { name: { firstName: ` ${"N".repeat(120)}`, lastName: { odd: 1 } } } } });
    expect(signInCalls()[0]![1]).toMatchObject({ idToken: "apple-token", firstName: "N".repeat(100), lastName: undefined });
  });

  it.each([
    ["SOCIAL_SIGN_IN_UNAVAILABLE", 401, "Server sentence", "Server sentence"],
    ["SOCIAL_SIGN_IN_EMAIL_MISSING", 422, "Server sentence", "Server sentence"],
    ["SOCIAL_SIGN_IN_EMAIL_UNVERIFIED", 422, "Server sentence", "Server sentence"],
    ["SOCIAL_SIGN_IN_FAILED", 401, "Server sentence", "Server sentence"],
    ["STOREFRONT_ZONE_REQUIRED", 422, "Server sentence", "Server sentence"],
    ["A_CODE_ADDED_LATER", 422, "Server sentence", "Server sentence"],
    ["SOCIAL_SIGN_IN_NEEDS_REVIEW", 422, "Server sentence", "Server sentence"],
    ["VERIFICATION_EMAIL_NOT_SENT", 422, "Server sentence", "Server sentence"],
  ])("refused with %s: says so in clear words and a new try has a new number", async (code, status, message, words) => {
    answer = () => Promise.reject(new ApiClientError(status, { code, message }));
    show(page);
    await googleButton();
    await act(async () => googleConfig.callback({ credential: "google-token" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(words);
    expect(api.push).not.toHaveBeenCalled();
    await waitFor(() => expect(googleConfig.nonce).toBe("nonce-2"));
    expect(document.querySelector("[inert]")).toBeNull();
  });

  it("the shop cannot be reached: says so", async () => {
    answer = () => Promise.reject(new TypeError("Failed to fetch"));
    show(page);
    await googleButton();
    await act(async () => googleConfig.callback({ credential: "google-token" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn’t reach the shop/);
  });

  it("Apple: signs in with its answer, and only an answer to our own request", async () => {
    show(page);
    await appleButton();
    await appleSays("Success", { authorization: { id_token: "not-ours", state: "other" } });
    expect(signInCalls()).toHaveLength(0);
    await appleSays("Success", { authorization: { id_token: "apple-token", state: appleConfig.state } });
    expect(signInCalls()[0]).toEqual(["/storefront/auth/oauth/apple", expect.objectContaining({ idToken: "apple-token" }), { skipAuth: true }]);
  });

  it("Apple: a closed window is quiet, a blocked one is explained", async () => {
    show(page);
    await appleButton();
    for (const error of ["popup_closed_by_user", "user_cancelled_authorize", "user_trigger_new_signin_flow"])
      await appleSays("Failure", { error });
    expect(screen.queryByRole("alert")).toBeNull();
    await appleSays("Failure", { error: "popup_blocked_by_browser" });
    expect(screen.getByRole("alert")).toHaveTextContent("Your browser blocked the Apple window.");
  });
});

it("the buttons stay when passwords are off, and leave while a code is typed in", async () => {
  show(<LoginPageView />, ON, ["emailPassword", "phonePassword"]);
  await googleButton();
  fireEvent.change(document.querySelector("#code-identifier")!, { target: { value: "ann@example.test" } });
  fireEvent.submit(document.querySelector("form")!);
  await waitFor(() => expect(document.querySelector("[id^=login-code]")).not.toBeNull());
  expect(screen.queryByText("Continue with Google")).toBeNull();
});

it("a page left open gets a new number before the old one ends, and keeps the keyboard's place", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  show(<LoginPageView />);
  (await googleButton()).focus();
  await act(async () => void (await vi.advanceTimersByTimeAsync(NONCE_USE_WITHIN_MS + 60_000)));
  expect(googleConfig.nonce).toBe("nonce-2");
  expect(appleConfig.nonce).toBe("nonce-2");
  expect(document.activeElement).toBe(await googleButton());
});
