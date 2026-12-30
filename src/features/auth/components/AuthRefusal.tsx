"use client";

import { useMemo, useState } from "react";
import { toastFailure } from "@/components/ui/Toaster";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import type { AuthFeedback } from "../hooks/useAuthForms";

/**
 * What the server refused on a sign-in, sign-up, code or password form: a line on the page that stays
 * until the next try, with the site's red toast (U115). The toast alone left after six seconds and the
 * page looked as if nothing had happened (711).
 */
export function useAuthRefusal(): { refusal: string | null; feedback: AuthFeedback } {
  const [refusal, setRefusal] = useState<string | null>(null);
  const feedback = useMemo<AuthFeedback>(
    () => ({
      onTry: () => setRefusal(null),
      onError: (error) => {
        const message = getUserFacingErrorMessage(error);
        setRefusal(message);
        toastFailure(message, { inline: true });
      },
    }),
    [],
  );
  return { refusal, feedback };
}

export function AuthRefusal({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="text-center text-label leading-normal text-[var(--sa-action-danger)]">
      {message}
    </p>
  ) : null;
}
