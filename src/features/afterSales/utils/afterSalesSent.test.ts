import { describe, expect, it } from "vitest";
import { englishTranslator } from "@/lib/i18n/messages";
import { afterSalesSentCopy, sentStage } from "./afterSalesSent";

describe("the page after sending a return or exchange (D147)", () => {
  it("an approved return says approved, never requested", () => {
    const copy = afterSalesSentCopy("return", "APPROVED", englishTranslator);
    expect(copy.title).toBe("Your return is approved");
    expect(copy.title).not.toMatch(/requested/i);
    expect(copy.next).not.toMatch(/email/i);
  });

  it("one waiting for review says so", () => {
    expect(sentStage("PENDING_REVIEW")).toBe("review");
    expect(sentStage("MANUAL_REVIEW")).toBe("review");
    expect(afterSalesSentCopy("exchange", "REQUESTED", englishTranslator).title).toBe("Your exchange is requested");
  });

  it("a declined one says it was not accepted", () => {
    expect(afterSalesSentCopy("return", "REJECTED", englishTranslator).title).toBe("Your return was not accepted");
  });
});
