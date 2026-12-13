import { describe, expect, it } from "vitest";
import { mergeNewestFirst, type AfterSalesListRow } from "./useAfterSalesList";

const ret = (id: string, at: string): AfterSalesListRow => ({ type: "return", key: `r-${id}`, createdAt: at, item: {} as never });
const exc = (id: string, at: string): AfterSalesListRow => ({ type: "exchange", key: `e-${id}`, createdAt: at, item: {} as never });

describe("all returns and exchanges, newest first (D149)", () => {
  it("shows both kinds together, newest first", () => {
    const rows = mergeNewestFirst([
      { rows: [ret("1", "2026-12-10T00:00:00Z")], hasMore: false },
      { rows: [exc("1", "2026-12-12T00:00:00Z")], hasMore: false },
    ]);
    expect(rows.map((row) => row.key)).toEqual(["e-1", "r-1"]);
  });

  it("never shows a row that a not-yet-loaded page could still come before", () => {
    const rows = mergeNewestFirst([
      { rows: [ret("1", "2026-12-12T00:00:00Z"), ret("2", "2026-12-11T00:00:00Z")], hasMore: true },
      { rows: [exc("1", "2026-12-12T12:00:00Z"), exc("2", "2026-12-01T00:00:00Z")], hasMore: false },
    ]);
    // Returns may still hold one from 12-05: the exchange from 12-01 waits for "Load more".
    expect(rows.map((row) => row.key)).toEqual(["e-1", "r-1", "r-2"]);
  });
});
