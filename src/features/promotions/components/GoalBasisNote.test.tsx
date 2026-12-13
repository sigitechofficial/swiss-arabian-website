import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// UAE-G1075: with a code in the bag, free delivery (what is paid) and offer goals (product prices
// after discounts) count different totals; each line says what it counts, only then.
const api = vi.hoisted(() => ({ data: null as unknown }));
vi.mock("../hooks/useApplicablePromotions", () => ({ useApplicablePromotions: () => ({ data: api.data }) }));

import { GoalBasisNote } from "./GoalBasisNote";
import { isMoneyGoal } from "../hooks/useGoalBasisLabels";

const spendLine = { campaignCode: "SPEND300", mechanic: "TIERED_SPEND", message: "Spend 40 more for 10% off" };
const piecesLine = { campaignCode: "MINIS", mechanic: "QUANTITY", message: "Add 2 more items to get 15% off." };
const bundleLine = { campaignCode: "OILS3", mechanic: "SET_BUNDLE", message: "Add 1 more from Perfume Oil to get 15% off." };
const offerDeliveryLine = { campaignCode: "FS250", mechanic: "FREE_SHIPPING", message: "Spend 70 more for free delivery" };

describe("GoalBasisNote (UAE-G1075)", () => {
  afterEach(cleanup);

  it("says nothing when free delivery and the goals count the same total", () => {
    api.data = { basesDiffer: false };
    const { container } = render(<GoalBasisNote line={spendLine} />);
    expect(container.textContent).toBe("");
  });

  it("names the basis of a money goal when a code makes them differ", () => {
    api.data = { basesDiffer: true };
    render(<GoalBasisNote line={spendLine} />);
    expect(screen.getByText("(on product prices after discounts)")).toBeInTheDocument();
  });

  it("never labels a goal counted in pieces", () => {
    api.data = { basesDiffer: true };
    const { container } = render(<GoalBasisNote line={piecesLine} />);
    expect(container.textContent).toBe("");
    expect(isMoneyGoal(piecesLine)).toBe(false);
    expect(isMoneyGoal(spendLine)).toBe(true);
  });

  it("never labels a bundle: it counts pieces (local click-through, 2026-12-13)", () => {
    api.data = { basesDiffer: true };
    const { container } = render(<GoalBasisNote line={bundleLine} />);
    expect(container.textContent).toBe("");
    expect(isMoneyGoal(bundleLine)).toBe(false);
    expect(isMoneyGoal({ campaignCode: "", mechanic: "CONFLICT", message: "x" })).toBe(false);
    expect(isMoneyGoal({ campaignCode: "G", mechanic: "GWP", message: "Choose your gift" })).toBe(false);
  });

  it("labels an offer's free delivery as a goal: its minimum counts product prices after discounts", () => {
    api.data = { basesDiffer: true };
    render(<GoalBasisNote line={offerDeliveryLine} />);
    expect(screen.getByText("(on product prices after discounts)")).toBeInTheDocument();
  });
});
