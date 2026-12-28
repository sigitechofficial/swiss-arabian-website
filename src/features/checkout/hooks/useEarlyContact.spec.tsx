import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useEarlyContact } from "./useEarlyContact";

const save = vi.hoisted(() => vi.fn());
vi.mock("../api/checkout.service", () => ({ saveCheckoutContact: save }));

const start = { checkoutSessionId: "s1", keepsContact: true as boolean | undefined, email: "", phone: "+971", countryCode: "AE" };
function form() {
  let input = { ...start };
  const hook = renderHook((props: typeof start) => useEarlyContact(props), { initialProps: input });
  return {
    type: (change: Partial<typeof start>) => hook.rerender((input = { ...input, ...change })),
    leave: () => act(async () => hook.result.current()),
  };
}

describe("a guest's contact before the order is placed (UAE-G1440)", () => {
  beforeEach(() => {
    save.mockReset().mockResolvedValue({ saved: true });
  });

  it("is sent when the field is left, once per value, and again when it changed", async () => {
    const f = form();
    f.type({ email: "guest@example.test" });
    expect(save).not.toHaveBeenCalled();
    await f.leave();
    await f.leave();
    expect(save.mock.calls).toEqual([["s1", { email: "guest@example.test" }]]);
    f.type({ phone: "+971501234567" });
    await f.leave();
    f.type({ email: "other@example.test" });
    await f.leave();
    expect(save.mock.calls.slice(1)).toEqual([
      ["s1", { phone: "+971501234567", countryCode: "AE" }],
      ["s1", { email: "other@example.test" }],
    ]);
  });

  it("sends nothing half typed, and nothing where the market does not keep it", async () => {
    const f = form();
    f.type({ email: "guest@exam", phone: "+97150" });
    await f.leave();
    for (const keepsContact of [false, undefined]) {
      f.type({ email: "guest@example.test", keepsContact });
      await f.leave();
    }
    expect(save).not.toHaveBeenCalled();
  });

  it("takes out what the shopper took out, and says it again for a new checkout", async () => {
    const f = form();
    await f.leave();
    expect(save).not.toHaveBeenCalled();
    f.type({ email: "guest@example.test", phone: "+971501234567" });
    await f.leave();
    f.type({ email: "", phone: "+971" });
    await f.leave();
    expect(save).toHaveBeenLastCalledWith("s1", { email: "", phone: "", countryCode: "AE" });
    f.type({ email: "guest@example.test", checkoutSessionId: "s2" });
    await f.leave();
    expect(save).toHaveBeenLastCalledWith("s2", { email: "guest@example.test" });
  });

  it("sends one after the other, and a failure stops nothing", async () => {
    let fail: (error: Error) => void = () => undefined;
    save.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
    const f = form();
    f.type({ email: "a@example.test" });
    await f.leave();
    f.type({ email: "b@example.test" });
    await f.leave();
    expect(save).toHaveBeenCalledTimes(1);
    await act(async () => fail(new Error("offline")));
    expect(save).toHaveBeenLastCalledWith("s1", { email: "b@example.test" });
  });
});
