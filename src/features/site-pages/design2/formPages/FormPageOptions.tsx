"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { appEnv } from "@/lib/config/runtime";
import { FoldingFormPage } from "./FoldingFormPage";
import type { FormPageProps } from "./FormPageParts";
import { OneCardFormPage } from "./OneCardFormPage";
import { OpenCardsFormPage } from "./OpenFormPage";
import { StepFormPage } from "./StepFormPage";
import { WholeFormPage } from "./WholeFormPage";

/**
 * PREVIEW ONLY: MUST NEVER REACH THE SHOP. `?option=1|1a|1b|2|3` shows a design of "Join our team" and
 * "Become a sales partner" to choose from (owner, 2026-12-31); without it the page is as it was.
 * This file is the whole switch. Once one is chosen: draw that page directly in d2OnlyPage.tsx, delete
 * this file and the other pages beside it, and what only the old page used (WebsiteForm, FormReview's
 * page, websiteFormChrome's cards and pills, FormFieldControl without `compact`).
 * As a safety net a production website ignores the parameter.
 */
const OPTIONS: Readonly<Record<string, (props: FormPageProps) => ReactNode>> = {
  "1": FoldingFormPage,
  "1a": OpenCardsFormPage,
  "1b": OneCardFormPage,
  "2": StepFormPage,
  "3": WholeFormPage,
};

export function FormPageOptions({ current, ...page }: FormPageProps & { current: ReactNode }) {
  const option = useSearchParams().get("option")?.toLowerCase();
  const Page = option && appEnv() !== "production" ? OPTIONS[option] : undefined;
  return Page ? <Page {...page} /> : current;
}
