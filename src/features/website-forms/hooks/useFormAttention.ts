import { useEffect, useRef } from "react";
import { fieldId } from "../formScope";
import type { WebsiteFormState } from "./useWebsiteForm";

/** Moves focus and the page: to the thanks once sent, to the top once emptied, to the first answer to look at once refused. */
export function useFormAttention(attention: WebsiteFormState["attention"], firstWrong: string | undefined, scope: string) {
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const failure = useRef<HTMLDivElement>(null);
  const handled = useRef(0);
  useEffect(() => {
    if (!attention || handled.current === attention.turn) return;
    handled.current = attention.turn;
    if (attention.to === "problems" && firstWrong) {
      const field = document.getElementById(fieldId(scope, firstWrong));
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: "center" });
    } else if (attention.to === "failure") {
      failure.current?.focus({ preventScroll: true });
      failure.current?.scrollIntoView({ block: "center" });
    } else {
      heading.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    }
  }, [attention, firstWrong, scope]);
  return { panel, heading, failure };
}
