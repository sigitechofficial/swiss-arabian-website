import { describe, expect, it } from "vitest";
import { checkoutContactEmail } from "./checkoutEmail";

describe("checkoutContactEmail (D98)", () => {
  it("after signing in, the account's email replaces the one an earlier guest checkout saved", () => {
    expect(checkoutContactEmail({ current: "old@guest.test", typed: false, accountEmail: "me@account.test", savedEmail: "old@guest.test" })).toBe(
      "me@account.test",
    );
  });
  it("what the shopper typed here always stays", () => {
    expect(checkoutContactEmail({ current: "typed@x.test", typed: true, accountEmail: "me@account.test" })).toBe("typed@x.test");
  });
  it("a guest gets the email saved with this bag's checkout", () => {
    expect(checkoutContactEmail({ current: "", typed: false, accountEmail: null, savedEmail: "old@guest.test" })).toBe("old@guest.test");
  });
  it("an account without an email (phone sign-up) keeps what is there", () => {
    expect(checkoutContactEmail({ current: "x@y.test", typed: false, accountEmail: "+971500000000" })).toBe("x@y.test");
  });
});
