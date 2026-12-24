import { notFound } from "next/navigation";

/** A brand without a policies hub (Swiss Arabian): /policies is not a page. */
export function NoPoliciesHub(): never {
  notFound();
}
