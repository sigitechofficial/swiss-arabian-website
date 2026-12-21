import { describe, expect, it } from "vitest";
import { requestProgress } from "./requestProgress";

const at = (steps: ReturnType<typeof requestProgress>) => steps?.findIndex((step) => step.state === "current");

describe("request progress line", () => {
  it("moves a return from requested to refunded", () => {
    const ret = (status: string) => at(requestProgress({ returnNumber: "RN-1", status }));
    expect(["REQUESTED", "APPROVED", "IN_TRANSIT", "INSPECTED", "REFUND_PENDING", "REFUNDED"].map(ret)).toEqual([0, 1, 1, 2, 2, 3]);
  });

  it("moves an exchange from requested to completed", () => {
    const ex = (status: string) => at(requestProgress({ exchangeNumber: "EX-1", status }));
    expect(["REQUESTED", "WAITING_FOR_RETURN", "REPLACEMENT_ORDER_CREATED", "REPLACEMENT_SHIPPED", "COMPLETED"].map(ex)).toEqual([0, 1, 2, 3, 4]);
  });

  it("marks the steps before as done and the rest as next", () => {
    const steps = requestProgress({ exchangeNumber: "EX-1", status: "RETURN_RECEIVED" });
    expect(steps?.map((step) => step.state)).toEqual(["done", "done", "current", "next", "next"]);
  });

  it("shows no line for a request that ended another way or is on hold", () => {
    for (const status of ["REJECTED", "CANCELLED", "CLOSED", "FAILED", "MANUAL_REVIEW"]) {
      expect(requestProgress({ returnNumber: "RN-1", status })).toBeNull();
    }
  });
});
