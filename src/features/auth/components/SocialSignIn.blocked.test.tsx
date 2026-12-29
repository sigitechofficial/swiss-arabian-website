import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SiteIntegrationsProvider } from "@/lib/site/SiteIntegrationsProvider";
import { SITE_INTEGRATIONS_OFF } from "@/lib/site/siteIntegrations.types";
import { SocialSignIn } from "./SocialSignIn";

const requestSignInNonce = vi.hoisted(() => vi.fn());
vi.mock("../api/auth.service", async (load) => ({ ...(await load<object>()), requestSignInNonce }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/login",
  useSearchParams: () => new URLSearchParams(),
}));

it("offline or blocked: says which sign-in did not load, and tries again on request", async () => {
  let works = false;
  const append = HTMLHeadElement.prototype.append;
  HTMLHeadElement.prototype.append = function (...nodes) {
    for (const node of nodes as HTMLScriptElement[])
      queueMicrotask(() => (works ? node.onload : node.onerror)?.call(node, new Event("x") as never));
  };
  Object.assign(window, {
    google: {
      accounts: { id: { initialize: vi.fn(), renderButton: (el: HTMLElement) => (el.innerHTML = '<div role="button">Continue with Google</div>') } },
    },
  });
  requestSignInNonce.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValue({ nonce: "n", expiresAt: "" });
  render(
    <SiteIntegrationsProvider value={{ ...SITE_INTEGRATIONS_OFF, signIn: { google: { clientId: "made-up" }, apple: null } }}>
      <SocialSignIn />
    </SiteIntegrationsProvider>,
  );
  // The shop's own number could not be fetched.
  expect(await screen.findByText(/Google sign-in didn’t load/)).toBeInTheDocument();
  // Then the number comes, but Google's script is blocked.
  await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Try again" })));
  expect(await screen.findByText(/Google sign-in didn’t load/)).toBeInTheDocument();
  expect(requestSignInNonce).toHaveBeenCalledTimes(2);
  works = true;
  await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Try again" })));
  expect(await screen.findByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
  expect(screen.queryByText(/didn’t load/)).toBeNull();
  HTMLHeadElement.prototype.append = append;
});
