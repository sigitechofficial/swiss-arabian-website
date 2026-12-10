"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useEmailLinkRedirect } from "../hooks/useEmailLinks";

/** Swiss Arabian's "taking you there" page for a journey email's button (logic: useEmailLinkRedirect). */
export function EmailLinkRedirect() {
  const copy = useShopCopy();
  const { failed } = useEmailLinkRedirect();

  return (
    // The page's one heading says what is happening (UAE-G941); not a second <main> in the shop's.
    <div className="mx-auto flex min-h-[40vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      {failed ? (
        <>
          <h1 role="alert" className="m-0 text-base font-normal">{copy("emailLinkFailed")}</h1>
          <LocaleLink href="/" className="text-sm underline">
            {copy("emailLinkHome")}
          </LocaleLink>
        </>
      ) : (
        <h1 role="status" className="m-0 text-base font-normal">{copy("emailLinkOpening")}</h1>
      )}
    </div>
  );
}
