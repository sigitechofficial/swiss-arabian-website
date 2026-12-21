import { afterEach, describe, expect, it } from "vitest";
import { warmUpPaymob } from "./paymobPixel";

/** UAE-G1181: a checkout offering a Paymob card opens the connections and starts the script before the form. */
describe("warmUpPaymob", () => {
  afterEach(() => {
    document.head.querySelectorAll('link[rel="preconnect"], script[data-paymob-pixel]').forEach((node) => node.remove());
  });

  it("opens the market's Paymob API and card-frame origins once, and starts the Pixel script", () => {
    warmUpPaymob("ae");
    warmUpPaymob("AE");
    const hrefs = [...document.head.querySelectorAll('link[rel="preconnect"]')].map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["https://uae.paymob.com", "https://uae.checkout.paymob.com"]);
    expect(document.head.querySelectorAll("script[data-paymob-pixel]")).toHaveLength(1);
  });

  it("follows the market: Saudi Arabia and Oman use their own Paymob hosts; an unknown country opens none", () => {
    warmUpPaymob("SA");
    warmUpPaymob("OM");
    warmUpPaymob("KW");
    const hrefs = [...document.head.querySelectorAll('link[rel="preconnect"]')].map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual([
      "https://ksa.paymob.com",
      "https://ksa.checkout.paymob.com",
      "https://oman.paymob.com",
      "https://om.checkout.paymob.com",
    ]);
  });
});
