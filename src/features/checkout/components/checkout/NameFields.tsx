"use client";

import { useState, type ChangeEvent } from "react";
import { joinFullName, splitFullName } from "@/lib/format/personName";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { fld } from "@/styles/checkoutChrome";
import { HALF_WIDTH } from "../../utils/fieldWidths";
import { FieldErrorText, fieldErrorProps, useFieldErrorMap } from "./FieldErrors";

/**
 * First and last name of the delivery ("del") or bill-to ("bill") address. The order keeps one full
 * name, so the two are joined as they are typed.
 */
export function NameFields({
  prefix,
  value,
  onChange,
}: {
  prefix: "del" | "bill";
  /** The full name. */
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const t = useShopCopy();
  const errorsByName = useFieldErrorMap();
  // What is typed in each box is kept apart ("Mary Ann" + "Smith"); a name that came from elsewhere
  // (the account, a saved address) is split at its first space.
  const [typed, setTyped] = useState({ first: "", last: "" });
  const split = splitFullName(value);
  const shown =
    joinFullName(typed.first, typed.last) === value ? typed : { first: split.firstName, last: split.lastName ?? "" };
  const type = (part: "first" | "last") => (event: ChangeEvent<HTMLInputElement>) => {
    // No leading space: a box holding only spaces would count as filled in.
    const next = { ...shown, [part]: event.target.value.trimStart() };
    setTyped(next);
    onChange({ target: { value: joinFullName(next.first, next.last) } } as ChangeEvent<HTMLInputElement>);
  };
  const autoComplete = prefix === "bill" ? "billing " : "";
  return (
    <>
      <label className={`${fld} ${HALF_WIDTH}`}>
        <span>{t("account.firstName")}</span>
        <input
          type="text"
          name={`${prefix}FirstName`}
          required
          autoComplete={`${autoComplete}given-name`}
          value={shown.first}
          onChange={type("first")}
          {...fieldErrorProps(errorsByName, `${prefix}FirstName`)}
        />
        <FieldErrorText name={`${prefix}FirstName`} />
      </label>
      <label className={`${fld} ${HALF_WIDTH}`}>
        <span>{t("account.lastName")}</span>
        <input
          type="text"
          name={`${prefix}LastName`}
          required
          autoComplete={`${autoComplete}family-name`}
          value={shown.last}
          onChange={type("last")}
          {...fieldErrorProps(errorsByName, `${prefix}LastName`)}
        />
        <FieldErrorText name={`${prefix}LastName`} />
      </label>
    </>
  );
}
