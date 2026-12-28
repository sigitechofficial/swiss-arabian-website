"use client";

import type { AuthMethod } from "../schemas/auth.schema";
import type { useLoginFlow } from "../hooks/useAuthForms";

/**
 * Where a store signs its customers in with the email only (or the mobile only): the way in for a
 * customer who signed up with just the other one, and the way back.
 */
export function OtherContactLink({
  flow,
  words,
  className,
}: {
  flow: Pick<ReturnType<typeof useLoginFlow>, "otherMethod" | "isClosedMethod" | "setMethod">;
  words: Record<"only" | "back", Record<AuthMethod, string>>;
  className: string;
}) {
  const { otherMethod } = flow;
  if (!otherMethod) return null;
  return (
    <button type="button" className={className} onClick={() => flow.setMethod(otherMethod)}>
      {words[flow.isClosedMethod ? "back" : "only"][otherMethod]}
    </button>
  );
}
