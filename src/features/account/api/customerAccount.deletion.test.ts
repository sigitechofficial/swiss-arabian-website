import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountDeletionNotNowError, deleteMyAccount } from "./customerAccount.service";

/**
 * Deleting the account with the server of the same release and with the one before it (UAE-G1448). The old server's answers are
 * those of 11c692e60: its request form knows `confirm` only, and it refuses any other field before it does anything.
 */
const credit = [{ marketCode: "UAE", marketName: "UAE", currencyCode: "AED", balance: "80.00" }];
const DONE = { status: 200, body: { success: true, data: { deleted: true, anonymizedAt: "2026-12-28T10:00:00.000Z" } } };
const refusal = (status: number, code: string, errors: object[] = []) => ({
  status,
  body: { success: false, statusCode: status, code, message: "x", data: null, error: { type: code, code, message: "x" }, errors },
});
const field = (name: string, code: string) => ({ field: name, code, message: "Some details aren’t right.", source: "VALIDATION" });

const sent: Array<Record<string, unknown>> = [];
let deleted = false;
const server = (answer: (body: Record<string, unknown>) => { status: number; body: object }) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      sent.push(body);
      const given = answer(body);
      if (given === DONE) deleted = true;
      return new Response(JSON.stringify(given.body), { status: given.status, headers: { "content-type": "application/json" } });
    }),
  );
const oldServer = () =>
  server((body) => {
    const unknown = Object.keys(body).filter((key) => key !== "confirm");
    return unknown.length ? refusal(400, "VALIDATION_ERROR", unknown.map((key) => field(key, "whitelistValidation"))) : DONE;
  });

beforeEach(() => {
  sent.length = 0;
  deleted = false;
});
afterEach(() => vi.unstubAllGlobals());

describe("deleting the account", () => {
  it("old server, no store credit: asked once more without the field it does not know", async () => {
    oldServer();
    await expect(deleteMyAccount([])).resolves.toMatchObject({ deleted: true });
    expect(sent).toEqual([{ confirm: true, storeCreditSeen: [] }, { confirm: true }]);
  });

  it("old server, store credit shown: nothing is deleted, and it is said that it cannot be done just now", async () => {
    oldServer();
    // It names no market in its answer; even if it did, it would not know the field.
    for (const shown of [[{ balance: "80.00", currencyCode: "AED" }], credit])
      await expect(deleteMyAccount(shown)).rejects.toBeInstanceOf(AccountDeletionNotNowError);
    expect(deleted).toBe(false);
    expect(sent.every((body) => "storeCreditSeen" in body)).toBe(true);
  });

  it("new server, credit arrived meanwhile: also a shopper who was shown none is asked, never deleted by a second try", async () => {
    server(() => refusal(409, "ACCOUNT_DELETION_CREDIT_CHANGED"));
    await expect(deleteMyAccount([])).rejects.toMatchObject({ status: 409, code: "ACCOUNT_DELETION_CREDIT_CHANGED" });
    await expect(deleteMyAccount(credit)).rejects.toMatchObject({ code: "ACCOUNT_DELETION_CREDIT_CHANGED" });
    expect(sent).toHaveLength(2);
  });

  it.each([
    ["a value it does not take", refusal(400, "VALIDATION_ERROR", [field("storeCreditSeen[0].balance", "isNumberString")])],
    ["the same field for another reason", refusal(400, "VALIDATION_ERROR", [field("storeCreditSeen", "arrayMaxSize")])],
    ["another field it does not know", refusal(400, "VALIDATION_ERROR", [field("confirm", "whitelistValidation")])],
    ["the shop is closed", refusal(400, "BAD_REQUEST")],
    ["a fault of its own", refusal(500, "INTERNAL_SERVER_ERROR")],
  ])("new server, %s: the refusal stands, it is not tried again", async (_name, answer) => {
    server(() => answer);
    await expect(deleteMyAccount([])).rejects.toMatchObject({ status: answer.status });
    expect(sent).toHaveLength(1);
    expect(deleted).toBe(false);
  });

  it("new server: what was shown is sent, also that there was none", async () => {
    server(() => DONE);
    await deleteMyAccount(credit);
    await deleteMyAccount([]);
    expect(sent).toEqual([
      { confirm: true, storeCreditSeen: [{ marketCode: "UAE", currencyCode: "AED", balance: "80.00" }] },
      { confirm: true, storeCreditSeen: [] },
    ]);
  });
});
