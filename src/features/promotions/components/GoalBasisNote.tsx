"use client";

import { isMoneyGoal, useGoalBasisLabels } from "../hooks/useGoalBasisLabels";
import type { ProgressRailLine } from "../types/promotions";

/** What an offer goal's amount counts, said only when free delivery counts another total. */
export function GoalBasisNote({ line }: { line: ProgressRailLine | null | undefined }) {
  const { goal } = useGoalBasisLabels();
  if (!goal || !isMoneyGoal(line)) return null;
  return <span className="ms-1 whitespace-nowrap opacity-80" data-goal-basis="">{goal}</span>;
}
