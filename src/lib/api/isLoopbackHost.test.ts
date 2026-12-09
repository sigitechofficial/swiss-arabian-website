import { describe, expect, it } from "vitest";
import { isLoopbackHost } from "./storefrontHost";

describe("this machine under any local name (phones on the same Wi-Fi)", () => {
  it.each([
    "localhost:3194",
    "sa.localhost",
    "127.0.0.1",
    "192.168.100.10:3194",
    "10.0.0.7",
    "172.20.1.5",
  ])("%s is this machine", (host) => expect(isLoopbackHost(host)).toBe(true));

  it.each([
    "uae.swissarabian.com",
    "172.32.0.1",
    "8.8.8.8",
    "192.169.1.1",
    "10.0.0.256",
  ])("%s is not", (host) => expect(isLoopbackHost(host)).toBe(false));
});
