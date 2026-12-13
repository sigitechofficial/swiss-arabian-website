import { beforeEach, describe, expect, it } from "vitest";
import { rememberSignInIntent, takeSignInIntent } from "./signInIntent";

describe("sign-in intent (D96)", () => {
  beforeEach(() => window.sessionStorage.clear());

  it("is kept for the sign-in and runs once", () => {
    rememberSignInIntent({ kind: "wishlistAdd", productId: "p1" }, 1_000);
    expect(takeSignInIntent(2_000)).toEqual({ kind: "wishlistAdd", productId: "p1" });
    expect(takeSignInIntent(3_000)).toBeNull();
  });

  it("is dropped after 30 minutes", () => {
    rememberSignInIntent({ kind: "wishlistAdd", productId: "p1" }, 0);
    expect(takeSignInIntent(31 * 60 * 1000)).toBeNull();
  });

  it("ignores anything it did not write", () => {
    window.sessionStorage.setItem("shop.signInIntent", '{"kind":"other","productId":"x","at":1}');
    expect(takeSignInIntent(2)).toBeNull();
    window.sessionStorage.setItem("shop.signInIntent", "not json");
    expect(takeSignInIntent(2)).toBeNull();
  });
});
