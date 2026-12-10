import { afterEach, describe, expect, it } from "vitest";
import { readTrackingProof, storeTrackingProof } from "./trackingProof";

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe("tracking proof on this device (UAE-G716)", () => {
  it("keeps a typed email or phone in this tab only, never in local storage", () => {
    storeTrackingProof("sa-ae-1001", { contact: "sara@example.com" });
    expect(readTrackingProof("SA-AE-1001")).toEqual({ contact: "sara@example.com" });
    expect(JSON.stringify({ ...window.localStorage })).not.toContain("sara@example.com");
  });

  it("keeps the email link for the order, and it wins over a typed contact", () => {
    storeTrackingProof("SA-AE-1001", { contact: "sara@example.com" });
    storeTrackingProof("SA-AE-1001", { link: "order-1.sig" });
    expect(readTrackingProof("SA-AE-1001")).toEqual({ link: "order-1.sig" });
    expect(readTrackingProof("SA-AE-1002")).toBeNull();
  });

  it("an access token stored by an older build still opens the order", () => {
    window.localStorage.setItem("sa_order_token_SA-AE-1001", "tok");
    expect(readTrackingProof("SA-AE-1001")).toEqual({ orderAccessToken: "tok" });
  });
});
