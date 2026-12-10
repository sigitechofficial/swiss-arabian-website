/**
 * Storefront identity sent as `x-storefront-host`.
 * The backend resolves Brand from this host. Never substitute a default domain.
 */

import { localStorefrontHost } from "@/lib/config/runtime";
import { localStorefrontForHost } from "@/lib/storefront/localStorefront";

/** First value when a proxy sends a comma-separated forwarded-host list. */
export function storefrontHostFromHeaderValues(
  forwardedHost: string | null | undefined,
  host: string | null | undefined,
): string | null {
  const forwarded = firstHostToken(forwardedHost);
  if (forwarded) return forwarded;
  return firstHostToken(host);
}

export function browserStorefrontHost(): string | null {
  if (typeof window === "undefined") return null;
  return firstHostToken(window.location.host);
}

function firstHostToken(value: string | null | undefined): string | null {
  if (!value) return null;
  const token = value.split(",")[0]?.trim() ?? "";
  return token.length > 0 ? token : null;
}

/** A private network address (192.168.x.x, 10.x.x.x, 172.16-31.x.x): a phone on the same Wi-Fi. */
function isPrivateNetworkAddress(host: string): boolean {
  const parts = host.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  return a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

/**
 * Names that are never a public website address: localhost, *.localhost, and private network
 * addresses (10.x, 172.16-31.x, 192.168.x). They resolve to the configured storefront host instead of
 * being looked up as a website. This holds everywhere, not only on a developer's machine:
 * - locally, a phone on the same Wi-Fi opens http://192.168.x.x:port (it got the "not one of our
 *   websites" 404 before);
 * - on Azure, internal requests such as health probes reach the container by its 10.x address; they
 *   now use the configured host (or none) instead of sending the raw IP to the backend as an unknown
 *   site. Shoppers always arrive through public hosts, so their requests are unaffected.
 */
export function isLoopbackHost(host: string): boolean {
  const normalized = host.toLowerCase().replace(/:\d+$/, "");
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "[::1]" ||
    normalized.endsWith(".localhost") ||
    isPrivateNetworkAddress(normalized) ||
    localDevHosts().has(normalized)
  );
}

/**
 * Extra names of this machine for local testing, such as an ngrok tunnel opened from a phone
 * (`NEXT_PUBLIC_LOCAL_DEV_HOSTS=name.ngrok-free.dev`, comma-separated). Never set on a deployed site.
 */
function localDevHosts(): ReadonlySet<string> {
  return new Set(
    (process.env.NEXT_PUBLIC_LOCAL_DEV_HOSTS ?? "")
      .split(",")
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Local only: the shop host a local address stands for — the `*.localhost`
 * alias's shop (`sp.localhost` → sapil.test), else STOREFRONT_HOST. Deployed
 * websites always know the shopper's address.
 */
export function configuredStorefrontHost(liveHost?: string | null): string | null {
  const local = localStorefrontForHost(liveHost);
  if (local) return local.host;
  return localStorefrontHost() || null;
}

type ServerHostResolver = () => Promise<string | null>;

const SERVER_HOST_RESOLVER = Symbol.for("swissarabian.serverStorefrontHostResolver");

type HostResolverGlobal = typeof globalThis & {
  [SERVER_HOST_RESOLVER]?: ServerHostResolver;
};

/**
 * Instrumentation and the page bundle are separate copies of this module.
 * A module variable set at startup is invisible to the request, so the
 * product page calls the API with no storefront host.
 */
export function setServerStorefrontHostResolver(resolver: ServerHostResolver): void {
  (globalThis as HostResolverGlobal)[SERVER_HOST_RESOLVER] = resolver;
}

export async function readRegisteredServerHost(): Promise<string | null> {
  const resolver = (globalThis as HostResolverGlobal)[SERVER_HOST_RESOLVER];
  if (!resolver) return null;
  return resolver();
}

export async function resolveStorefrontHost(): Promise<string | null> {
  if (typeof window !== "undefined") {
    const live = browserStorefrontHost();
    if (live && !isLoopbackHost(live)) return live;
    // localhost is not a registered storefront. Sending it makes markets 400
    // and the product page renders as unavailable.
    return configuredStorefrontHost(live);
  }
  const server = await readRegisteredServerHost();
  if (server && !isLoopbackHost(server)) return server;
  return configuredStorefrontHost(server);
}
