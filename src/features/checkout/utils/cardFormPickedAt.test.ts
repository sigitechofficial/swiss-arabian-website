import { afterEach, describe, expect, it, vi } from "vitest";
import {
  issueKind,
  reportCardFormEvent,
  resetCardFormReports,
  setCardFormPickedAt,
  setCardFormReportCheckout,
} from "./cardFormIssue";

const sendCardFormEvent = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("../api/checkout.service", () => ({ sendCardFormEvent }));

const loaded = (attempt = 0) =>
  ({
    provider: "paymob",
    stage: "frame",
    reason: "ok",
    outcome: "loaded",
    attempt,
    elapsedMs: 900,
  }) as const;

afterEach(() => {
  resetCardFormReports();
  setCardFormPickedAt(null);
  sendCardFormEvent.mockClear();
  vi.useRealTimers();
});

// UAE-G1181 part 2: the backend log shows the whole wait, from the shopper's tap to the card frame.
describe("pickedMs on the card form's loaded report", () => {
  it("is the time since the pick, on the first loaded report only", () => {
    vi.useFakeTimers();
    vi.setSystemTime(10_000);
    setCardFormReportCheckout("sess-1");
    setCardFormPickedAt(Date.now());
    vi.setSystemTime(11_250);
    reportCardFormEvent(loaded(0));
    reportCardFormEvent(loaded(1));
    expect(sendCardFormEvent).toHaveBeenNthCalledWith(
      1,
      "sess-1",
      expect.objectContaining({ pickedMs: 1250 }),
    );
    expect(sendCardFormEvent).toHaveBeenNthCalledWith(
      2,
      "sess-1",
      expect.objectContaining({ pickedMs: undefined }),
    );
  });

  it("is left out when no card method was picked (another method, or the form opened on load)", () => {
    setCardFormReportCheckout("sess-1");
    setCardFormPickedAt(null);
    reportCardFormEvent(loaded());
    expect(sendCardFormEvent).toHaveBeenCalledWith(
      "sess-1",
      expect.objectContaining({ pickedMs: undefined }),
    );
  });
});

// Dev 2026-12-20: only the first form of a page reached the log; later picks were dropped as repeats.
describe("every form shown is reported", () => {
  it("sends a loaded line per form, each later pick with its own pickedMs", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
    setCardFormReportCheckout("sess-1");
    reportCardFormEvent(loaded()); // opened with the card saved: no pick
    setCardFormPickedAt(Date.now());
    vi.setSystemTime(1_950);
    reportCardFormEvent(loaded()); // first pick
    setCardFormPickedAt(Date.now());
    vi.setSystemTime(3_450);
    reportCardFormEvent(loaded()); // second pick
    expect(sendCardFormEvent).toHaveBeenCalledTimes(3);
    expect(
      sendCardFormEvent.mock.calls.map((call) => (call as unknown[])[1]),
    ).toEqual([
      expect.objectContaining({ pickedMs: undefined }),
      expect.objectContaining({ pickedMs: 950 }),
      expect.objectContaining({ pickedMs: 1500 }),
    ]);
  });

  it("still says a failure only once per page", () => {
    setCardFormReportCheckout("sess-1");
    const failed = {
      provider: "paymob",
      stage: "frame",
      reason: "frame_timeout",
      outcome: "failed",
      attempt: 0,
      elapsedMs: 15000,
    } as const;
    reportCardFormEvent(failed);
    reportCardFormEvent(failed);
    expect(sendCardFormEvent).toHaveBeenCalledTimes(1);
  });
});

describe("a pick the backend refuses (method_unavailable)", () => {
  it("tells the shopper to choose another way, like no account", () => {
    expect(issueKind("method_unavailable")).toBe("unavailable");
  });
});
