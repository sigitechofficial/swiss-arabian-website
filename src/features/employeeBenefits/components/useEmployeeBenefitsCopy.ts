"use client";

import { useMemo } from "react";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { EMPLOYEE_BENEFITS_COPY_NAMES, type EmployeeBenefitsCopyName } from "../types/employeeBenefits";

type EmployeeBenefitsCopy = Record<EmployeeBenefitsCopyName, string>;

/** The employee benefits texts in the page's language (`employee.copy.<name>` in `src/messages`). */
export function useEmployeeBenefitsCopy(): EmployeeBenefitsCopy {
  const t = useShopCopy();
  return useMemo(
    () =>
      Object.fromEntries(
        EMPLOYEE_BENEFITS_COPY_NAMES.map((name) => [name, t(`employee.copy.${name}` as MessageKey)]),
      ) as EmployeeBenefitsCopy,
    [t],
  );
}
